import { CapabilityCard } from './CapabilityCard.js';
import { useApiData } from './useApiData.js';

type Activity = { type: string; minutes: number; points: number; occurredAt?: string };
type ActivitiesResponse = { activities: Activity[] };

export default function Activities() {
  const { data, error, loading } = useApiData<ActivitiesResponse>('/api/activities', 'activities');
  const activities = data?.activities ?? [];

  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      loading={loading}
      error={error}
      isEmpty={!loading && !error && activities.length === 0}
      emptyMessage="No activities yet."
    >
      <ul className="list-group">
        {activities.map((activity, index) => (
          <li className="list-group-item" key={`${activity.type}-${activity.occurredAt ?? index}`}>
            <strong>{activity.type}</strong> — {activity.minutes} minutes, {activity.points} points
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
