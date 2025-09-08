import React from 'react';
import { View, Text, Button, StyleSheet, Alert } from 'react-native';
import { StackScreenProps } from '@react-navigation/stack';
import { RootStackParamList } from '../types';
import { deleteMedication } from '../services/database';

type MedicationDetailScreenProps = StackScreenProps<RootStackParamList, 'MedicationDetail'>;

const MedicationDetailScreen = ({ route, navigation }: MedicationDetailScreenProps) => {
    const { medication } = route.params;

    const handleEdit = () => {
        navigation.navigate('AddMedication', { medication });
    };

    const handleDelete = async () => {
        Alert.alert(
            'Delete Medication',
            `Are you sure you want to delete ${medication.name}?`,
            [
                {
                    text: 'Cancel',
                    style: 'cancel',
                },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteMedication(medication.id);
                            navigation.goBack();
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete medication');
                        }
                    },
                },
            ]
        );
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>{medication.name}</Text>
            <Text style={styles.detail}>Dosage: {medication.dosage}</Text>
            <Text style={styles.detail}>Schedule: {medication.schedule}</Text>
            
            <View style={styles.buttonContainer}>
                <Button title="Edit" onPress={handleEdit} />
                <View style={styles.buttonSpacer} />
                <Button title="Delete" onPress={handleDelete} color="red" />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
    },
    detail: {
        fontSize: 18,
        marginVertical: 10,
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginTop: 30,
    },
    buttonSpacer: {
        width: 20,
    },
});

export default MedicationDetailScreen;