import { useLocalSearchParams } from 'expo-router';
import { EditCountdown } from '../../countdown-form';

export default function CountdownScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    return <EditCountdown countdownId={Number(id)} />;
}
