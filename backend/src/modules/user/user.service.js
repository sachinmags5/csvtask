import User from "./user.model.js";

export const findExistingPhones = async (phones) => {
  const users = await User.find(
    { phone: { $in: phones } },
    { phone: 1, _id: 0 },
  );

  return users.map((u) => u.phone);
};

export const bulkInsertUsers = async (users) => {
  return await User.insertMany(users, { ordered: false });
};

export const getPaginatedUsers = async (page, limit) => {
  const skip = (page - 1) * limit;

  const total = await User.countDocuments();

  const users = await User.find()
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 });

  return {
    users,
    total,
  };
};
