import { useLocalSearchParams } from 'expo-router';
import { NewCountdown } from '../../countdown-form';

export default function NewCountdownScreen() {
    const draft = useLocalSearchParams<{
        title?: string;
        date?: string;
        category?: string;
        group?: string;
    }>();
    return <NewCountdown {...draft} />;
}
