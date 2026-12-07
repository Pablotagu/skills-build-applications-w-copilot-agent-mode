import { CapabilityCard } from './CapabilityCard.js';
import { useApiData } from './useApiData.js';

type WorkoutSuggestion = { title: string; focus: string; minutes: number; difficulty: string; reason: string };
type WorkoutsResponse = { suggestions: WorkoutSuggestion[] };
const userEmail = 'mona@example.com';

export default function Workouts() {
  const path = `/api/workouts/suggestions/${encodeURIComponent(userEmail)}`;
  const { data, error, loading } = useApiData<WorkoutsResponse>(path, 'workout suggestions');
  const suggestions = data?.suggestions ?? [];

  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      loading={loading}
      error={error}
      isEmpty={!loading && !error && suggestions.length === 0}
      emptyMessage="No workout suggestions yet."
    >
      <ul className="list-group">
        {suggestions.map((workout) => (
          <li className="list-group-item" key={workout.title}>
            <strong>{workout.title}</strong> — {workout.focus}, {workout.minutes} minutes, {workout.difficulty}.
            <p className="mb-0">{workout.reason}</p>
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
