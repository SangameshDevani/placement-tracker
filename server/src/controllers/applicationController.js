const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { STATUSES, ACTIVE_STATUSES } = require('../utils/constants');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Every query is scoped by `user`, so one user can never read or change another's data.
const findOwned = async (req) => {
  const doc = await Application.findOne({ _id: req.params.id, user: req.user._id });
  if (!doc) throw new ApiError(404, 'Application not found');
  return doc;
};

exports.list = asyncHandler(async (req, res) => {
  const { status, q, sort, page, limit } = req.validatedQuery;

  const filter = { user: req.user._id };
  if (status) filter.status = status;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ company: rx }, { role: rx }, { location: rx }];
  }

  // Mongo sorts missing dates first in ascending order; push "no deadline" to the end instead.
  const sortStages = {
    newest: { createdAt: -1, _id: -1 },
    company: { company: 1, _id: 1 },
    deadline: { _noDeadline: 1, deadline: 1, _id: 1 },
  };

  const [data, total] = await Promise.all([
    Application.aggregate([
      { $match: filter },
      { $addFields: { _noDeadline: { $cond: [{ $ifNull: ['$deadline', null] }, 0, 1] } } },
      { $sort: sortStages[sort] },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      { $project: { _noDeadline: 0, __v: 0 } },
    ]),
    Application.countDocuments(filter),
  ]);

  res.json({
    data,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

exports.create = asyncHandler(async (req, res) => {
  const status = req.body.status || 'Wishlist';
  const doc = await Application.create({
    ...req.body,
    status,
    user: req.user._id,
    statusHistory: [{ status }],
  });
  res.status(201).json({ data: doc });
});

exports.getOne = asyncHandler(async (req, res) => {
  res.json({ data: await findOwned(req) });
});

exports.update = asyncHandler(async (req, res) => {
  const doc = await findOwned(req);
  const previousStatus = doc.status;

  doc.set(req.body); // body keys are whitelisted by the zod schema (no `user`, no `statusHistory`)
  if (req.body.status && req.body.status !== previousStatus) {
    doc.statusHistory.push({ status: doc.status });
  }

  await doc.save(); // runs mongoose validators
  res.json({ data: doc });
});

exports.remove = asyncHandler(async (req, res) => {
  const doc = await findOwned(req);
  await doc.deleteOne();
  res.status(204).send();
});

exports.stats = asyncHandler(async (req, res) => {
  const grouped = await Application.aggregate([
    { $match: { user: req.user._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  grouped.forEach(({ _id, count }) => {
    byStatus[_id] = count;
  });
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);

  // Deadlines are date-only values stored at UTC midnight; use the requested calendar date.
  const today = req.validatedQuery.today || new Date().toISOString().slice(0, 10);
  const startOfToday = new Date(`${today}T00:00:00.000Z`);
  const in7Days = new Date(startOfToday.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [upcoming, overdue] = await Promise.all([
    Application.find({
      user: req.user._id,
      status: { $in: ACTIVE_STATUSES },
      deadline: { $gte: startOfToday, $lte: in7Days },
    })
      .sort({ deadline: 1 })
      .limit(5)
      .select('company role status deadline'),
    Application.countDocuments({
      user: req.user._id,
      status: { $in: ACTIVE_STATUSES },
      deadline: { $lt: startOfToday },
    }),
  ]);

  res.json({ data: { total, byStatus, upcoming, overdue } });
});
