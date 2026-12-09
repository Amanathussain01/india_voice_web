
import React, { useEffect, useState } from 'react';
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
import * as SecureStore from 'expo-secure-store';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '@/context/AuthContext';
import { API_BASE } from '../constants/api';

const TOKEN_KEY = 'iv_public_token';

const services = [
  'Logo and identity design',
  'Social media branding',
  'Personal profile promotion',
  'Digital marketing',
  'News/media coverage',
  'Promotional campaigns',
  'Other',
];

const LOCATION_API = `${API_BASE}/api/public/india`;

type Option = {
  code: string;
  name: string;
};

type ReferenceFile = {
  uri: string;
  name: string;
  mimeType?: string | null;
};

export default function IndividualBrandingScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [values, setValues] = useState<Record<string, string>>({});
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [files, setFiles] = useState<ReferenceFile[]>([]);

  const [states, setStates] = useState<Option[]>([]);
  const [districts, setDistricts] = useState<Option[]>([]);
  const [stateCode, setStateCode] = useState('');

  const [loadingStates, setLoadingStates] = useState(true);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [picker, setPicker] = useState<'state' | 'district' | null>(null);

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
        if (!response.ok) throw new Error('States load failed');

        const result = await response.json();
        const list = Array.isArray(result)
          ? result
          : result.states || result.data || [];

        setStates(
          list.map((item: any) => ({
            code: String(item.code || item.stateCode || item.id || ''),
            name: item.name || item.stateName || '',
          })).filter((item: Option) => item.code && item.name)
        );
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

    const loadDistricts = async () => {
      setLoadingDistricts(true);

      try {
        const response = await fetch(
          `${LOCATION_API}/states/${encodeURIComponent(stateCode)}/districts`
        );

        if (!response.ok) throw new Error('Districts load failed');

        const result = await response.json();
        const list = Array.isArray(result)
          ? result
          : result.districts || result.data || [];

        setDistricts(
          list.map((item: any) => ({
            code: String(item.code || item.districtCode || item.id || ''),
            name: item.name || item.districtName || '',
          })).filter((item: Option) => item.code && item.name)
        );
      } catch {
        Alert.alert('Error', 'District list load nahi ho paayi.');
      } finally {
        setLoadingDistricts(false);
      }
    };

    loadDistricts();
  }, [stateCode]);

  const toggleService = (service: string) => {
    setSelectedServices(current =>
      current.includes(service)
        ? current.filter(item => item !== service)
        : [...current, service]
    );
  };

  const pickReferenceFiles = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/jpeg',
          'image/png',
          'image/webp',
        ],
        copyToCacheDirectory: true,
        multiple: true,
      });

      if (result.canceled) return;

      const maxSize = 10 * 1024 * 1024;

      const validFiles = result.assets.filter(file => {
        if (file.size && file.size > maxSize) {
          Alert.alert(
            'File too large',
            `${file.name} maximum 10 MB ka hona chahiye.`
          );
          return false;
        }
        return true;
      });

      setFiles(current => [...current, ...validFiles.map(file => ({
        uri: file.uri,
        name: file.name,
        mimeType: file.mimeType,
      }))]);
    } catch {
      Alert.alert('Error', 'Reference files select nahi ho paayi.');
    }
  };

  const removeFile = (index: number) => {
    setFiles(current => current.filter((_, i) => i !== index));
  };

  const validate = () => {
    const required = [
      ['mobile', 'Mobile number'],
      ['city', 'City'],
      ['state', 'State'],
      ['district', 'District'],
      ['profession', 'Profession / Occupation'],
      ['description', 'Branding requirements'],
    ];

    for (const [key, label] of required) {
      if (!values[key]?.trim()) {
        Alert.alert('Required field', `${label} fill karein.`);
        return false;
      }
    }

    if (!/^[0-9]{10}$/.test((values.mobile || '').replace(/\D/g, ''))) {
      Alert.alert('Invalid mobile', '10 digit mobile number enter karein.');
      return false;
    }

    if (selectedServices.length === 0) {
      Alert.alert('Select services', 'Kam se kam ek branding service select karein.');
      return false;
    }

    return true;
  };

  const submitRequest = async () => {
    if (!user) {
      Alert.alert('Login required', 'Please login first.');
      router.push('/(tabs)/profile');
      return;
    }

    if (!validate()) return;

    setSubmitting(true);

    try {
      const payload = {
        brandingType: 'individual',
        fullName: user.name || '',
        email: user.email || '',
        mobile: values.mobile.trim(),
        city: values.city.trim(),
        state: values.state,
        district: values.district,
        profession: values.profession.trim(),
        personalBrandName: values.personalBrandName || '',
        socialMediaLinks: values.socialMediaLinks || '',
        services: selectedServices,
        targetAudience: values.targetAudience || '',
        budgetRange: values.budgetRange || '',
        preferredCompletionDate: values.preferredCompletionDate || '',
        description: values.description.trim(),
      };

      const formData = new FormData();
      formData.append('data', JSON.stringify(payload));

      files.forEach(file => {
        formData.append('referenceFiles', {
          uri: file.uri,
          name: file.name,
          type: file.mimeType || 'application/octet-stream',
        } as any);
      });

      const token = await SecureStore.getItemAsync(TOKEN_KEY);

      if (!token) {
        throw new Error('Login session expired. Please login again.');
      }

      const result = await new Promise<{
        status: number;
        responseText: string;
      }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        xhr.open(
          'POST',
          `${API_BASE}/api/community/branding-requests`
        );

        xhr.setRequestHeader('Authorization', `Bearer ${token}`);

        xhr.onload = () => resolve({
          status: xhr.status,
          responseText: xhr.responseText,
        });

        xhr.onerror = () => reject(
          new Error('Network error while submitting branding request.')
        );

        xhr.ontimeout = () => reject(
          new Error('Request timed out. Please try again.')
        );

        xhr.timeout = 120000;
        xhr.send(formData);
      });

      let responseData: any = {};

      try {
        responseData = JSON.parse(result.responseText || '{}');
      } catch {
        throw new Error('Server returned an invalid response.');
      }

      if (result.status === 401) {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        throw new Error('Session expired. Please login again.');
      }

      if (result.status < 200 || result.status >= 300) {
        throw new Error(
          responseData.message || `Server error: ${result.status}`
        );
      }

      Alert.alert(
        'Request Submitted',
        'Your branding request has been submitted successfully.',
        [{ text: 'OK', onPress: () => router.back() }]
      );

      setFiles([]);
      setSelectedServices([]);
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
      editable?: boolean;
      placeholder?: string;
      keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'url';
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
        autoCapitalize={key === 'email' ? 'none' : 'sentences'}
      />
    </View>
  );

  const selectField = (
    label: string,
    value: string,
    type: 'state' | 'district',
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

  const chooseOption = (item: Option) => {
    if (picker === 'state') {
      setStateCode(item.code);
      setField('state', item.name);
      setField('district', '');
    } else if (picker === 'district') {
      setField('district', item.name);
    }

    setPicker(null);
  };

  const pickerItems = picker === 'state' ? states : districts;

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.heading}>Login Required</Text>
        <Text style={styles.subtitle}>
          Individual Branding request submit karne ke liye login karein.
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
        <Text style={styles.topLabel}>INDIA VOICE BRANDING</Text>
        <Text style={styles.heading}>Individual Branding</Text>
        <Text style={styles.subtitle}>
          Build and promote your personal brand with India Voice.
        </Text>

        {section('Personal & Professional Information', <>
          {input('Full Name', 'fullName', {
            required: true,
            editable: false,
          })}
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
          {input('City', 'city', { required: true })}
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
          {input('Profession / Occupation', 'profession', { required: true })}
          {input('Personal Brand Name (Optional)', 'personalBrandName')}
          {input('Social Media Profile Links (Optional)', 'socialMediaLinks', {
            multiline: true,
            placeholder: 'Instagram, Facebook, LinkedIn, etc.',
          })}
        </>)}

        {section('Select Branding Services', <>
          <Text style={styles.helper}>
            Select at least one service *
          </Text>

          {services.map(service => {
            const selected = selectedServices.includes(service);

            return (
              <TouchableOpacity
                key={service}
                style={[styles.service, selected && styles.serviceSelected]}
                onPress={() => toggleService(service)}
              >
                <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                  {selected && <Text style={styles.checkmark}>✓</Text>}
                </View>
                <Text style={[styles.serviceText, selected && styles.serviceTextSelected]}>
                  {service}
                </Text>
              </TouchableOpacity>
            );
          })}
        </>)}

        {section('Branding Requirements', <>
          {input('Target Audience (Optional)', 'targetAudience')}
          {input('Budget Range (Optional)', 'budgetRange', {
            placeholder: 'e.g. ₹5,000 - ₹10,000',
          })}
          {input('Preferred Completion Date (Optional)', 'preferredCompletionDate', {
            placeholder: 'YYYY-MM-DD',
          })}
          {input('Describe Your Branding Requirements', 'description', {
            required: true,
            multiline: true,
            placeholder: 'Describe your branding goals and requirements...',
          })}
        </>)}

        {section('Reference Files (Optional)', <>
          <Text style={styles.helper}>
            PDF, DOC, DOCX, JPG, PNG, WEBP — maximum 10 MB per file.
          </Text>

          <TouchableOpacity
            style={styles.uploadButton}
            onPress={pickReferenceFiles}
          >
            <Text style={styles.uploadText}>＋ Add Reference Files</Text>
          </TouchableOpacity>

          {files.map((file, index) => (
            <View key={`${file.name}-${index}`} style={styles.fileRow}>
              <Text style={styles.fileName} numberOfLines={1}>
                {file.name}
              </Text>
              <TouchableOpacity onPress={() => removeFile(index)}>
                <Text style={styles.removeText}>Remove</Text>
              </TouchableOpacity>
            </View>
          ))}
        </>)}

        <Text style={styles.requiredNote}>* Required fields</Text>

        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.submitDisabled]}
          disabled={submitting}
          onPress={submitRequest}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>Submit Branding Request</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={!!picker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Select {picker}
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
                <Text style={styles.emptyText}>No options available.</Text>
              }
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F6F8' },
  content: { padding: 18, paddingBottom: 45 },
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
    paddingTop: 50,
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
  field: { marginBottom: 14 },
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
  multiline: { minHeight: 95, paddingTop: 12 },
  disabledInput: { backgroundColor: '#F0F1F3' },
  selectInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: { color: '#172033', fontSize: 14 },
  placeholder: { color: '#999', fontSize: 14 },
  arrow: { fontSize: 19, color: '#777' },
  helper: {
    fontSize: 12,
    color: '#777',
    marginBottom: 12,
    lineHeight: 18,
  },
  service: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E4E9',
    borderRadius: 9,
    marginBottom: 9,
  },
  serviceSelected: {
    borderColor: '#E51C32',
    backgroundColor: '#FFF5F6',
  },
  checkbox: {
    width: 21,
    height: 21,
    borderWidth: 1.5,
    borderColor: '#AEB3BD',
    borderRadius: 5,
    marginRight: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: '#E51C32',
    borderColor: '#E51C32',
  },
  checkmark: { color: '#fff', fontWeight: '900', fontSize: 13 },
  serviceText: { color: '#303746', fontSize: 13, flex: 1 },
  serviceTextSelected: { color: '#B51B2D', fontWeight: '700' },
  uploadButton: {
    borderWidth: 1,
    borderColor: '#E51C32',
    borderStyle: 'dashed',
    padding: 15,
    borderRadius: 9,
    backgroundColor: '#FFF8F8',
    alignItems: 'center',
  },
  uploadText: { color: '#D71930', fontSize: 13, fontWeight: '700' },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    padding: 10,
    backgroundColor: '#F5F6F8',
    borderRadius: 7,
  },
  fileName: { color: '#303746', flex: 1, fontSize: 12, marginRight: 8 },
  removeText: { color: '#E51C32', fontSize: 12, fontWeight: '700' },
  requiredNote: { color: '#777', fontSize: 12, marginBottom: 12 },
  submitButton: {
    backgroundColor: '#E51C32',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  submitDisabled: { opacity: 0.65 },
  submitText: { color: '#FFFFFF', fontWeight: '900', fontSize: 15 },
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
  closeText: { fontSize: 22, color: '#555', paddingHorizontal: 8 },
  option: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  optionText: { fontSize: 15, color: '#222' },
  emptyText: { textAlign: 'center', padding: 25, color: '#777' },
});
