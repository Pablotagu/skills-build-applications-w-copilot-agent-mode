import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

type ServiceError = Error & { status: number };

function serviceError(message: string, status: number): ServiceError {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseId(value: unknown, field: string): string {
  if (typeof value !== 'string' || !mongoose.Types.ObjectId.isValid(value)) {
    throw serviceError(`${field} must be a valid ID`, 400);
  }
  return value;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw serviceError('Activity body must be an object', 400);

  const userId = parseId(input.userId, 'userId');
  const teamId = parseId(input.teamId, 'teamId');
  if (typeof input.type !== 'string' || !input.type.trim()) {
    throw serviceError('type is required', 400);
  }
  if (typeof input.minutes !== 'number' || !Number.isFinite(input.minutes) || input.minutes < 1) {
    throw serviceError('minutes must be a positive number', 400);
  }

  const user = await User.findById(userId).select('_id');
  if (!user) throw serviceError('User not found', 404);
  const team = await Team.findById(teamId).select('_id');
  if (!team) throw serviceError('Team not found', 404);

  return Activity.create({
    user: user._id,
    team: team._id,
    type: input.type.trim(),
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw serviceError('Team body must be an object', 400);
  if (typeof input.name !== 'string' || !input.name.trim()) {
    throw serviceError('name is required', 400);
  }
  if (typeof input.mascot !== 'string' || !input.mascot.trim()) {
    throw serviceError('mascot is required', 400);
  }

  const rawMembers = input.members ?? [];
  if (!Array.isArray(rawMembers)) throw serviceError('members must be an array', 400);
  const members = [...new Set(rawMembers.map((member) => parseId(member, 'member')))];
  if (members.length > 0) {
    const existingMembers = await User.countDocuments({ _id: { $in: members } });
    if (existingMembers !== members.length) throw serviceError('One or more members were not found', 404);
  }

  return Team.create({ name: input.name.trim(), mascot: input.mascot.trim(), members });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ teamName: string; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    {
      $lookup: {
        from: Team.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $unwind: '$team' },
    { $sort: { totalPoints: -1, 'team.name': 1 } },
    { $project: { _id: 0, teamName: '$team.name', totalPoints: 1 } },
  ]);
  return totals.map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const email = userEmail.trim().toLowerCase();
  if (!email) throw serviceError('userEmail is required', 400);
  const user = await User.findOne({ email }).select('_id fitnessGoal').lean();
  if (!user) throw serviceError('User not found', 404);

  const [recentActivity, workouts] = await Promise.all([
    Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean(),
    Workout.find().lean(),
  ]);
  const preferredFocuses = [user.fitnessGoal, recentActivity?.type].filter(
    (focus): focus is string => Boolean(focus),
  );
  const ranked = [...workouts].sort((a, b) => {
    const aRank = preferredFocuses.indexOf(a.focus);
    const bRank = preferredFocuses.indexOf(b.focus);
    return (aRank < 0 ? Number.MAX_SAFE_INTEGER : aRank) - (bRank < 0 ? Number.MAX_SAFE_INTEGER : bRank)
      || a.title.localeCompare(b.title);
  });

  return ranked.map((workout) => {
    const matchedFocus = preferredFocuses.find((focus) => focus === workout.focus);
    const reason = matchedFocus === user.fitnessGoal
      ? `Recommended for your ${user.fitnessGoal} fitness goal.`
      : matchedFocus && recentActivity
        ? `Recommended based on your recent ${recentActivity.type} activity.`
        : 'Suggested as an additional workout option.';
    return { ...workout, reason };
  });
}

export { User };
