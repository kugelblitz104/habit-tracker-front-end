import { useLocalSearchParams } from 'expo-router';
import { EditHabit } from '../../../habit-form';

export default function EditHabitScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    return <EditHabit habitId={Number(id)} />;
}
