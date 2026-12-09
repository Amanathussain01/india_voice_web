import React, { useEffect, useState } from 'react';
import { File } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '@/context/AuthContext';
import { API_BASE } from '../constants/api';

const LOCATION_API = 'https://india-lgd-index-api.vercel.app/v1';

const TOKEN_KEY = 'iv_public_token';

const positions = [
  'Reporter',
  'District Bureau Chief',
  'State Bureau Chief',
  'Bureau Chief',
  'Senior Reporter',
  'News Anchor',
  'Video Journalist',
  'Photojournalist',
  'Sub-Editor',
  'Content Writer',
  'Social Media Executive',
  'Camera Operator',
  'Digital News Editor',
  'Other',
];

type Option = {
  code: string;
  name: string;
};

type FileAsset = {
  uri: string;
  name: string;
  mimeType?: string | null;
};

export default function JobApplicationScreen() {
  const router = useRouter();
  const { user, authFetch } = useAuth();

  const [values, setValues] = useState<Record<string, string>>({});
  const [states, setStates] = useState<Option[]>([]);
  const [districts, setDistricts] = useState<Option[]>([]);
  const [stateCode, setStateCode] = useState('');

  const [resume, setResume] = useState<FileAsset | null>(null);
  const [photo, setPhoto] = useState<FileAsset | null>(null);

  const [loadingStates, setLoadingStates] = useState(true);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [picker, setPicker] = useState<'state' | 'district' | 'position' | null>(null);

  const setField = (key: string, value: string) => {
    setValues(current => ({ ...current, [key]: value }));
  };

  useEffect(() => {
    if (user) {
      setValues(current => ({
        ...current,
        fullName: user.name || '',
        email: user.email || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    const loadStates = async () => {
      try {
        const response = await fetch(`${LOCATION_API}/states`);
        if (!response.ok) throw new Error('States load nahi ho paaye');

        const result = await response.json();
        setStates(result.data || []);
      } catch (error) {
        Alert.alert('Error', 'State list load nahi ho paayi.');
      } finally {
        setLoadingStates(false);
      }
    };

    loadStates();
  }, []);

  useEffect(() => {
    if (!stateCode) {
      setDistricts([]);
      return;
    }

    const controller = new AbortController();

    const loadDistricts = async () => {
      setLoadingDistricts(true);

      try {
        const response = await fetch(
          `${LOCATION_API}/districts?state=${stateCode}`,
          { signal: controller.signal }
        );

        if (!response.ok) throw new Error('Districts load nahi ho paaye');

        const result = await response.json();
        setDistricts(result.data || []);
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          Alert.alert('Error', 'District list load nahi ho paayi.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingDistricts(false);
        }
      }
    };

    loadDistricts();

    return () => controller.abort();
  }, [stateCode]);

  const pickResume = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) return;

      const file = result.assets[0];

      if (file.size && file.size > 10 * 1024 * 1024) {
        Alert.alert('File too large', 'Resume maximum 10 MB ka hona chahiye.');
        return;
      }

      setResume({
        uri: file.uri,
        name: file.name,
        mimeType: file.mimeType,
      });
    } catch {
      Alert.alert('Error', 'Resume select nahi ho paaya.');
    }
  };

  const pickPhoto = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/jpeg', 'image/png', 'image/webp'],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) return;

      const file = result.assets[0];

      if (file.size && file.size > 5 * 1024 * 1024) {
        Alert.alert('File too large', 'Photo maximum 5 MB ka hona chahiye.');
        return;
      }

      setPhoto({
        uri: file.uri,
        name: file.name,
        mimeType: file.mimeType,
      });
    } catch {
      Alert.alert('Error', 'Photo select nahi ho paayi.');
    }
  };

  const validate = () => {
    const required = [
      ['mobile', 'Mobile number'],
      ['dateOfBirth', 'Date of birth'],
      ['state', 'State'],
      ['district', 'District'],
      ['city', 'City'],
      ['address', 'Full address'],
      ['position', 'Position'],
      ['experience', 'Experience'],
      ['qualification', 'Highest qualification'],
      ['skills', 'Skills'],
      ['languages', 'Languages known'],
      ['motivation', 'Why do you want to join India Voice?'],
    ];

    for (const [key, label] of required) {
      if (!values[key]?.trim()) {
        Alert.alert('Required field', `${label} fill karein.`);
        return false;
      }
    }

    if (!resume) {
      Alert.alert('Resume required', 'Please upload your Resume/CV.');
      return false;
    }

    if (!/^[0-9]{10}$/.test(values.mobile.replace(/\D/g, ''))) {
      Alert.alert('Invalid mobile', '10 digit mobile number enter karein.');
      return false;
    }

    return true;
  };


const submitApplication = async () => {
  if (!user) {
    Alert.alert('Login required', 'Please login first.');
    router.push('/(tabs)/profile');
    return;
  }

  if (!validate()) return;

  setSubmitting(true);

  try {
    const payload = {
      ...values,
      fullName: user.name || '',
      email: user.email || '',
      position: values.position,
    };

    // FormData: har field sirf ek baar append hogi
    const formData = new FormData();

    formData.append('data', JSON.stringify(payload));

    if (resume) {
      formData.append('resume', {
        uri: resume.uri,
        name: resume.name,
        type: resume.mimeType || 'application/pdf',
      } as any);
    }

    if (photo) {
      formData.append('profilePhoto', {
        uri: photo.uri,
        name: photo.name,
        type: photo.mimeType || 'image/jpeg',
      } as any);
    }

    const token = await SecureStore.getItemAsync(TOKEN_KEY);

    if (!token) {
      throw new Error('Login session expired. Please login again.');
    }

    // XMLHttpRequest upload
    const uploadResult = await new Promise<{
      status: number;
      responseText: string;
    }>((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      xhr.open(
        'POST',
        `${API_BASE}/api/community/job-applications`
      );

      xhr.setRequestHeader(
        'Authorization',
        `Bearer ${token}`
      );

      xhr.onload = () => {
        resolve({
          status: xhr.status,
          responseText: xhr.responseText,
        });
      };

      xhr.onerror = () => {
        reject(new Error('Network error while uploading application.'));
      };

      xhr.ontimeout = () => {
        reject(new Error('Upload timed out. Please try again.'));
      };

      xhr.timeout = 120000;

      // Content-Type manually set MAT karna
      xhr.send(formData);
    });


    let result: any = {};

    try {
      result = JSON.parse(uploadResult.responseText || '{}');
    } catch {
      throw new Error('Server returned an invalid response.');
    }

    if (
      uploadResult.status < 200 ||
      uploadResult.status >= 300
    ) {
      throw new Error(
        result.message || `Server error: ${uploadResult.status}`
      );
    }

    Alert.alert(
      'Application Submitted',
      'Your job application has been submitted successfully.',
      [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]
    );

    setResume(null);
    setPhoto(null);

  } catch (error: any) {

    Alert.alert(
      'Submission Failed',
      error?.message || String(error)
    );

  } finally {
    setSubmitting(false);
  }
};


  const input = (
    label: string,
    key: string,
    options: {
      required?: boolean;
      multiline?: boolean;
      placeholder?: string;
      editable?: boolean;
      keyboardType?: 'default' | 'email-address' | 'phone-pad';
    } = {}
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}{options.required ? ' *' : ''}
      </Text>
      <TextInput
        style={[
          styles.input,
          options.multiline && styles.multiline,
          options.editable === false && styles.disabledInput,
        ]}
        value={values[key] || ''}
        onChangeText={value => setField(key, value)}
        placeholder={options.placeholder || `Enter ${label}`}
        placeholderTextColor="#999"
        editable={options.editable !== false}
        multiline={options.multiline}
        keyboardType={options.keyboardType || 'default'}
        textAlignVertical={options.multiline ? 'top' : 'center'}
      />
    </View>
  );

  const selectField = (
    label: string,
    value: string,
    type: 'state' | 'district' | 'position',
    disabled = false
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label} *</Text>
      <TouchableOpacity
        style={[styles.input, styles.selectInput, disabled && styles.disabledInput]}
        disabled={disabled}
        onPress={() => setPicker(type)}
      >
        <Text style={value ? styles.selectText : styles.placeholder}>
          {value || `Select ${label}`}
        </Text>
        <Text style={styles.arrow}>⌄</Text>
      </TouchableOpacity>
    </View>
  );

  const section = (title: string, children: React.ReactNode) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );

  const pickerItems =
    picker === 'state'
      ? states
      : picker === 'district'
        ? districts
        : positions.map(position => ({ code: position, name: position }));

  const chooseOption = (item: Option) => {
    if (picker === 'state') {
      setStateCode(item.code);
      setField('state', item.name);
      setField('district', '');
    } else if (picker === 'district') {
      setField('district', item.name);
    } else if (picker === 'position') {
      setField('position', item.name);
    }

    setPicker(null);
  };

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.heading}>Login Required</Text>
        <Text style={styles.subtitle}>
          Job application submit karne ke liye login karein.
        </Text>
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
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.topLabel}>INDIA VOICE CAREERS</Text>
        <Text style={styles.heading}>Join India Voice</Text>
        <Text style={styles.subtitle}>
          Apply to become a part of the India Voice media network.
        </Text>

        {section(
          'Personal Information',
          <>
            {input('Full Name', 'fullName', { required: true, editable: false })}
            {input('Email Address', 'email', {
              required: true,
              editable: false,
              keyboardType: 'email-address',
            })}
            {input('Mobile Number', 'mobile', {
              required: true,
              keyboardType: 'phone-pad',
              placeholder: '10 digit mobile number',
            })}
            {input('Date of Birth', 'dateOfBirth', {
              required: true,
              placeholder: 'YYYY-MM-DD',
            })}
          </>
        )}

        {section(
          'Address Information',
          <>
            {selectField(
              'State',
              loadingStates ? 'Loading states...' : values.state || '',
              'state',
              loadingStates
            )}
            {selectField(
              'District',
              loadingDistricts ? 'Loading districts...' : values.district || '',
              'district',
              !stateCode || loadingDistricts
            )}
            {input('City', 'city', { required: true })}
            {input('Full Address', 'address', {
              required: true,
              multiline: true,
            })}
          </>
        )}

        {section(
          'Professional Information',
          <>
            {selectField('Applying for Position', values.position || '', 'position')}
            {input('Current Organization (Optional)', 'currentOrganization')}
            {input('Total Experience', 'experience', {
              required: true,
              placeholder: 'e.g. 2 years / Fresher',
            })}
            {input('Highest Qualification', 'qualification', { required: true })}
            {input('Specialization (Optional)', 'specialization')}
            {input('Skills', 'skills', {
              required: true,
              placeholder: 'Separate skills with commas',
            })}
            {input('Languages Known', 'languages', {
              required: true,
              placeholder: 'Hindi, English, etc.',
            })}
            {input('Previous Work Experience (Optional)', 'previousExperience', {
              multiline: true,
            })}
          </>
        )}

        {section(
          'Documents',
          <>
            <Text style={styles.label}>Resume / CV (PDF, DOC, DOCX) *</Text>
            <TouchableOpacity style={styles.uploadButton} onPress={pickResume}>
              <Text style={styles.uploadText}>
                {resume ? '✓ ' + resume.name : '＋ Upload Resume / CV'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.label}>Profile Photograph (Optional)</Text>
            <TouchableOpacity style={styles.uploadButton} onPress={pickPhoto}>
              <Text style={styles.uploadText}>
                {photo ? '✓ ' + photo.name : '＋ Upload Profile Photo'}
              </Text>
            </TouchableOpacity>
          </>
        )}

        {section(
          'Additional Information',
          <>
            {input('Why do you want to join India Voice?', 'motivation', {
              required: true,
              multiline: true,
              placeholder: 'Tell us why you want to join India Voice...',
            })}
          </>
        )}

        <Text style={styles.requiredNote}>* Required fields</Text>

        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.submitDisabled]}
          disabled={submitting}
          onPress={submitApplication}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>Submit Job Application</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={!!picker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Select {picker === 'position' ? 'Position' : picker}
              </Text>
              <TouchableOpacity onPress={() => setPicker(null)}>
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={pickerItems}
              keyExtractor={item => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.option}
                  onPress={() => chooseOption(item)}
                >
                  <Text style={styles.optionText}>{item.name}</Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  No options available.
                </Text>
              }
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F6F8',
  },
  content: {
    padding: 18,
    paddingBottom: 45,
  },
  center: {
    flex: 1,
    backgroundColor: '#F5F6F8',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  topLabel: {
    color: '#E51C32',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 2,
    marginTop: 12,
  },
  heading: {
    color: '#172033',
    fontSize: 28,
    fontWeight: '900',
    marginTop: 8,
  },
  subtitle: {
    color: '#737987',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 7,
    marginBottom: 20,
    textAlign: 'center',
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E8E9ED',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#172033',
    marginBottom: 16,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#303746',
    marginBottom: 7,
  },
  input: {
    borderWidth: 1,
    borderColor: '#DDE0E6',
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    color: '#172033',
    backgroundColor: '#FFFFFF',
  },
  multiline: {
    minHeight: 95,
    paddingTop: 12,
  },
  disabledInput: {
    backgroundColor: '#F0F1F3',
    color: '#777',
  },
  selectInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: {
    color: '#172033',
    fontSize: 14,
  },
  placeholder: {
    color: '#999',
    fontSize: 14,
  },
  arrow: {
    fontSize: 19,
    color: '#777',
  },
  uploadButton: {
    borderWidth: 1,
    borderColor: '#E51C32',
    borderStyle: 'dashed',
    padding: 15,
    borderRadius: 9,
    marginBottom: 18,
    backgroundColor: '#FFF8F8',
  },
  uploadText: {
    color: '#D71930',
    fontSize: 13,
    fontWeight: '700',
  },
  requiredNote: {
    color: '#777',
    fontSize: 12,
    marginBottom: 12,
  },
  submitButton: {
    backgroundColor: '#E51C32',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  submitDisabled: {
    opacity: 0.65,
  },
  submitText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    maxHeight: '75%',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#172033',
    textTransform: 'capitalize',
  },
  closeText: {
    fontSize: 22,
    color: '#555',
    paddingHorizontal: 8,
  },
  option: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  optionText: {
    fontSize: 15,
    color: '#222',
  },
  emptyText: {
    textAlign: 'center',
    padding: 25,
    color: '#777',
  },
});