import { useLocalSearchParams } from 'expo-router';
import { TaskDetail } from '../../task-detail';

export default function TaskScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    return <TaskDetail taskId={Number(id)} />;
}
