import { useLocalSearchParams } from 'expo-router';
import { HabitDetail } from '../../habit-detail';

export default function HabitScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    return <HabitDetail habitId={Number(id)} />;
}
