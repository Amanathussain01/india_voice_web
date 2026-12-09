
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
  ActivityIndicator,
  Modal,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';

const CATEGORIES = [
  'क्षेत्रीय',
  'देश',
  'दुनिया',
  'राजनीति',
  'बिज़नेस',
  'तकनीक',
  'खेल',
  'ऑटो',
  'मनोरंजन',
  'एस्ट्रोलॉजी',
  'जीवन मंत्रा',
  'जरा हटके',
];

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export default function PostNewsScreen() {
  const router = useRouter();
  const { user, authFetch } = useAuth();

  const [areaName, setAreaName] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('क्षेत्रीय');
  const [description, setDescription] = useState('');
  const [image, setImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const [categoryModal, setCategoryModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const pickImage = async () => {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission required', 'Gallery access allow karo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (result.canceled) return;

    const selectedImage = result.assets[0];
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ];

    if (
      selectedImage.mimeType &&
      !allowedTypes.includes(selectedImage.mimeType)
    ) {
      Alert.alert(
        'Invalid image',
        'Only JPG, PNG, WEBP or GIF images are allowed.'
      );
      return;
    }

    if (
      selectedImage.fileSize &&
      selectedImage.fileSize > MAX_IMAGE_SIZE
    ) {
      Alert.alert('Image too large', 'Image maximum 5 MB ki honi chahiye.');
      return;
    }

    setImage(selectedImage);
    setError('');
  };

  const submitNews = async () => {
    setError('');
    setSuccess('');

    if (
      !areaName.trim() ||
      !title.trim() ||
      !description.trim() ||
      !image
    ) {
      setError('Please fill all fields and select a news image.');
      return;
    }

    if (title.trim().length < 5) {
      setError('News title minimum 5 characters ka hona chahiye.');
      return;
    }

    if (description.trim().length < 20) {
      setError('Description minimum 20 characters ka hona chahiye.');
      return;
    }

    if (
      image.fileSize &&
      image.fileSize > MAX_IMAGE_SIZE
    ) {
      setError('Image maximum 5 MB ki honi chahiye.');
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();

      formData.append('areaName', areaName.trim());
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('category', category);

      formData.append('image', {
        uri: image.uri,
        name: image.fileName || 'news-image.jpg',
        type: image.mimeType || 'image/jpeg',
      } as any);

      const response = await authFetch('/api/community/posts', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || 'Could not submit news.');
      }

      setSuccess(
        'Your news has been submitted successfully. It will appear on the website after admin approval.'
      );

      setAreaName('');
      setTitle('');
      setDescription('');
      setCategory('क्षेत्रीय');
      setImage(null);
    } catch (err: any) {
      setError(err.message || 'Could not submit news. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.heading}>Please login first</Text>
        <TouchableOpacity
          style={styles.submitButton}
          onPress={() => router.push('/(tabs)/profile')}
        >
          <Text style={styles.submitText}>Go to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={styles.eyebrow}>COMMUNITY CONTRIBUTOR</Text>
        <Text style={styles.heading}>Post News</Text>
        <Text style={styles.subtitle}>
          Signed in as {user.name}. Every submission is reviewed by the
          editorial team.
        </Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Area name / location *</Text>
        <TextInput
          style={styles.input}
          value={areaName}
          onChangeText={setAreaName}
          placeholder="e.g. Ghaziabad, Uttar Pradesh"
          maxLength={120}
        />

        <Text style={styles.label}>News title *</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="Enter a clear headline"
        //   minLength={5}
          maxLength={180}
        />

        <Text style={styles.label}>Category *</Text>
        <TouchableOpacity
          style={styles.dropdown}
          onPress={() => setCategoryModal(true)}
        >
          <Text style={styles.dropdownText}>{category}</Text>
          <Text style={styles.arrow}>▼</Text>
        </TouchableOpacity>

        <Modal
          visible={categoryModal}
          transparent
          animationType="slide"
          onRequestClose={() => setCategoryModal(false)}
        >
          <View style={styles.modalBackground}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>Select Category</Text>

              {CATEGORIES.map(item => (
                <TouchableOpacity
                  key={item}
                  style={styles.categoryOption}
                  onPress={() => {
                    setCategory(item);
                    setCategoryModal(false);
                  }}
                >
                  <Text style={styles.categoryText}>{item}</Text>
                  {category === item && (
                    <Text style={styles.selectedMark}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}

              <TouchableOpacity
                onPress={() => setCategoryModal(false)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Text style={styles.label}>News description *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Write the full news report, including important details and context..."
          multiline
          textAlignVertical="top"
        //   minLength={20}
          maxLength={12000}
        />
        <Text style={styles.counter}>
          {description.length}/12000
        </Text>

        <Text style={styles.label}>
          Upload news image (JPG, PNG, WEBP or GIF; max 5 MB) *
        </Text>

        <TouchableOpacity
          style={styles.imageButton}
          onPress={pickImage}
        >
          <Text style={styles.imageButtonText}>
            {image ? 'Change Image' : '+ Choose News Image'}
          </Text>
        </TouchableOpacity>

        {image && (
          <View style={styles.previewBox}>
            <Image
              source={{ uri: image.uri }}
              style={styles.preview}
            />
            <Text style={styles.fileName}>
              {image.fileName || 'Selected image'}
              {image.fileSize
                ? ` (${Math.ceil(image.fileSize / 1024)} KB)`
                : ''}
            </Text>
            <TouchableOpacity onPress={() => setImage(null)}>
              <Text style={styles.removeImage}>Remove image</Text>
            </TouchableOpacity>
          </View>
        )}

        {!!error && (
          <Text style={styles.error}>{error}</Text>
        )}

        {!!success && (
          <Text style={styles.success}>{success}</Text>
        )}

        <TouchableOpacity
          style={[
            styles.submitButton,
            submitting && styles.disabledButton,
          ]}
          onPress={submitNews}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>
              Submit News for Approval
            </Text>
          )}
        </TouchableOpacity>

        <Text style={styles.note}>
          Your story will not appear publicly until an administrator
          approves it in the dashboard.
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>Back to Profile</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}


const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  container: {
    padding: 18,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 22,
  },
  eyebrow: {
    color: '#c62828',
    fontWeight: 'bold',
    letterSpacing: 2,
    fontSize: 12,
    paddingTop: 50,
  },
  heading: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#172b4d',
    marginTop: 7,
  },
  subtitle: {
    color: '#777',
    marginTop: 8,
    lineHeight: 21,
  },
  form: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e5e5',
    padding: 17,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#252525',
    marginBottom: 8,
    marginTop: 13,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 13,
    fontSize: 15,
    color: '#222',
  },
  dropdown: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dropdownText: {
    fontSize: 15,
    color: '#222',
  },
  arrow: {
    color: '#777',
  },
  textArea: {
    minHeight: 155,
  },
  counter: {
    textAlign: 'right',
    color: '#888',
    fontSize: 12,
    marginTop: 6,
  },
  imageButton: {
    borderWidth: 1,
    borderColor: '#c62828',
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  imageButtonText: {
    color: '#c62828',
    fontWeight: 'bold',
  },
  previewBox: {
    marginTop: 14,
  },
  preview: {
    width: '100%',
    height: 190,
    borderRadius: 9,
  },
  fileName: {
    color: '#666',
    fontSize: 12,
    marginTop: 7,
  },
  removeImage: {
    color: '#c62828',
    fontWeight: '600',
    marginTop: 8,
  },
  error: {
    color: '#b91c1c',
    backgroundColor: '#fee2e2',
    padding: 12,
    borderRadius: 7,
    marginTop: 15,
  },
  success: {
    color: '#166534',
    backgroundColor: '#dcfce7',
    padding: 12,
    borderRadius: 7,
    marginTop: 15,
    lineHeight: 20,
  },
  submitButton: {
    backgroundColor: '#172b4d',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  note: {
    color: '#888',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 13,
  },
  backButton: {
    alignItems: 'center',
    padding: 14,
  },
  backText: {
    color: '#c62828',
    fontWeight: '600',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 18,
    maxHeight: '85%',
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#172b4d',
    marginBottom: 12,
  },
  categoryOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  categoryText: {
    fontSize: 15,
    color: '#222',
  },
  selectedMark: {
    color: '#c62828',
    fontWeight: 'bold',
  },
  cancelButton: {
    padding: 13,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelText: {
    color: '#c62828',
    fontWeight: 'bold',
  },
});
