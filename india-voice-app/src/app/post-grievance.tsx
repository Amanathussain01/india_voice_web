
import React, { useEffect, useState } from 'react';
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
import { API_BASE } from '../constants/api';


type LocationOption = {
  code: string;
  name: string;
};

type AreaReporter = {
  id: string;
  name: string;
  reporterId?: string;
  vidhanSabha: string;
  parishad: string;
};

type SelectFieldProps = {
  label: string;
  value: string;
  placeholder: string;
  options: { label: string; value: string }[];
  onSelect: (value: string) => void;
  disabled?: boolean;
  loading?: boolean;
};

function SelectField({
  label,
  value,
  placeholder,
  options,
  onSelect,
  disabled = false,
  loading = false,
}: SelectFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label} *</Text>

      <TouchableOpacity
        style={[styles.dropdown, disabled && styles.disabled]}
        disabled={disabled}
        onPress={() => setVisible(true)}
      >
        <Text style={value ? styles.dropdownText : styles.placeholder}>
          {loading ? 'Loading...' : value || placeholder}
        </Text>
        <Text style={styles.arrow}>▼</Text>
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{label}</Text>

            <ScrollView>
              {options.map((item, index) => (
                <TouchableOpacity
                  key={`${item.value}-${index}`}
                  style={styles.option}
                  onPress={() => {
                    onSelect(item.value);
                    setVisible(false);
                  }}
                >
                  <Text style={styles.optionText}>{item.label}</Text>
                  {value === item.value && (
                    <Text style={styles.selected}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}

              {options.length === 0 && (
                <Text style={styles.emptyText}>No options available.</Text>
              )}
            </ScrollView>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setVisible(false)}
            >
              <Text style={styles.cancelText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function PostGrievanceScreen() {
  const router = useRouter();
  const { user, authFetch } = useAuth();

  const [states, setStates] = useState<LocationOption[]>([]);
  const [districts, setDistricts] = useState<LocationOption[]>([]);
  const [assemblies, setAssemblies] = useState<LocationOption[]>([]);

  const [stateCode, setStateCode] = useState('');
  const [districtCode, setDistrictCode] = useState('');
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');

  const [area, setArea] = useState('');
  const [vidhanSabha, setVidhanSabha] = useState('');
  const [parishad, setParishad] = useState('');

  const [reporters, setReporters] = useState<AreaReporter[]>([]);
  const [reporterId, setReporterId] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const [statesLoading, setStatesLoading] = useState(true);
  const [districtsLoading, setDistrictsLoading] = useState(false);
  const [assembliesLoading, setAssembliesLoading] = useState(false);
  const [reportersLoading, setReportersLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load states
  useEffect(() => {
    let active = true;

    async function loadStates() {
      try {
        const response = await fetch(
          `${API_BASE}/api/public/india/states`
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Could not load states.');
        }

        if (active) {
          setStates(data.states || []);
        }
      } catch (err: any) {
        if (active) {
          setError(err.message || 'Could not load states.');
        }
      } finally {
        if (active) setStatesLoading(false);
      }
    }

    loadStates();

    return () => {
      active = false;
    };
  }, []);

  // Load districts when state changes
  useEffect(() => {
    if (!stateCode) return;

    let active = true;

    async function loadDistricts() {
      setDistrictsLoading(true);

      try {
        const response = await fetch(
          `${API_BASE}/api/public/india/states/${encodeURIComponent(stateCode)}/districts`
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Could not load districts.');
        }

        if (active) {
          setDistricts(data.districts || []);
        }
      } catch (err: any) {
        if (active) {
          setError(err.message || 'Could not load districts.');
        }
      } finally {
        if (active) setDistrictsLoading(false);
      }
    }

    loadDistricts();

    return () => {
      active = false;
    };
  }, [stateCode]);

  // Load Vidhan Sabha when district changes
  useEffect(() => {
    if (!districtCode) return;

    let active = true;

    async function loadAssemblies() {
      setAssembliesLoading(true);

      try {
        const response = await fetch(
          `${API_BASE}/api/public/india/districts/${encodeURIComponent(districtCode)}/assemblies`
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || 'Could not load Vidhan Sabha names.'
          );
        }

        if (active) {
          setAssemblies(data.assemblies || []);
        }
      } catch (err: any) {
        if (active) {
          setError(err.message || 'Could not load Vidhan Sabha.');
        }
      } finally {
        if (active) setAssembliesLoading(false);
      }
    }

    loadAssemblies();

    return () => {
      active = false;
    };
  }, [districtCode]);

  // Find reporter for selected area
  useEffect(() => {
    if (!state || !district || !vidhanSabha || !parishad) {
      setReporters([]);
      setReporterId('');
      setReportersLoading(false);
      return;
    }

    let active = true;

    async function loadReporters() {
      setReportersLoading(true);
      setReporterId('');

      try {
        const params = new URLSearchParams({
          state,
          district,
          vidhanSabha,
          parishad,
        });

        const response = await fetch(
          `${API_BASE}/api/public/reporters-for-area?${params.toString()}`
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Could not load reporters.');
        }

        if (active) {
          const matching = data.reporters || [];
          setReporters(matching);
          setReporterId(matching[0]?.id || '');
        }
      } catch (err: any) {
        if (active) {
          setError(err.message || 'Could not load reporters.');
        }
      } finally {
        if (active) setReportersLoading(false);
      }
    }

    loadReporters();

    return () => {
      active = false;
    };
  }, [state, district, vidhanSabha, parishad]);

  const changeState = (code: string) => {
    const selected = states.find(item => item.code === code);

    setStateCode(code);
    setState(selected?.name || '');

    setDistricts([]);
    setAssemblies([]);
    setDistrictCode('');
    setDistrict('');
    setVidhanSabha('');
    setParishad('');

    setReporters([]);
    setReporterId('');
    setError('');
  };

  const changeDistrict = (code: string) => {
    const selected = districts.find(item => item.code === code);

    setDistrictCode(code);
    setDistrict(selected?.name || '');

    setAssemblies([]);
    setVidhanSabha('');
    setParishad(
      selected?.name ? `${selected.name} Parishad` : ''
    );

    setReporters([]);
    setReporterId('');
    setError('');
  };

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

    const selected = result.assets[0];
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ];

    if (
      selected.mimeType &&
      !allowedTypes.includes(selected.mimeType)
    ) {
      Alert.alert(
        'Invalid image',
        'JPG, PNG, WEBP or GIF image select karo.'
      );
      return;
    }

    if (selected.fileSize && selected.fileSize > 5 * 1024 * 1024) {
      Alert.alert('Image too large', 'Image maximum 5 MB ki honi chahiye.');
      return;
    }

    setImage(selected);
    setError('');
  };

  const submitGrievance = async () => {
    setError('');
    setSuccess('');

    if (
      !state ||
      !district ||
      !area.trim() ||
      !vidhanSabha ||
      !parishad ||
      !title.trim() ||
      !description.trim()
    ) {
      setError('Please fill all required fields.');
      return;
    }

    if (title.trim().length < 5) {
      setError('Grievance title minimum 5 characters ka hona chahiye.');
      return;
    }

    if (description.trim().length < 10) {
      setError('Description minimum 10 characters ka hona chahiye.');
      return;
    }

    try {
      setBusy(true);

      const formData = new FormData();

      formData.append('areaName', area.trim());
      formData.append('state', state);
      formData.append('district', district);
      formData.append('vidhanSabha', vidhanSabha);
      formData.append('parishad', parishad);

      if (reporterId) {
        formData.append('reporterId', reporterId);
      }

      formData.append('title', title.trim());
      formData.append('description', description.trim());

      if (image) {
        formData.append('image', {
          uri: image.uri,
          name: image.fileName || 'grievance-image.jpg',
          type: image.mimeType || 'image/jpeg',
        } as any);
      }

      const response = await authFetch(
        '/api/community/grievances',
        {
          method: 'POST',
          body: formData,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || 'Submission failed.');
      }

      setSuccess(
        'Your grievance was submitted. It will be visible publicly after admin approval.'
      );

      setArea('');
      setStateCode('');
      setDistrictCode('');
      setState('');
      setDistrict('');
      setDistricts([]);
      setAssemblies([]);
      setVidhanSabha('');
      setParishad('');
      setReporters([]);
      setReporterId('');
      setTitle('');
      setDescription('');
      setImage(null);
    } catch (err: any) {
      setError(err.message || 'Could not submit grievance.');
    } finally {
      setBusy(false);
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

  const stateOptions = states.map(item => ({
    label: item.name,
    value: item.code,
  }));

  const districtOptions = districts.map(item => ({
    label: item.name,
    value: item.code,
  }));

  const assemblyOptions = assemblies.map(item => ({
    label: `${item.name} Vidhan Sabha`,
    value: item.name,
  }));

  const parishadOptions = district
    ? [{ label: parishad, value: parishad }]
    : [];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={styles.eyebrow}>COMMUNITY SUPPORT</Text>
        <Text style={styles.heading}>Post Grievance</Text>
        <Text style={styles.subtitle}>
          Share a local issue for review by the India Voice team.
        </Text>
      </View>

      <View style={styles.form}>
        <SelectField
          label="State"
          value={state}
          placeholder="Select State / UT"
          options={stateOptions}
          onSelect={changeState}
          loading={statesLoading}
          disabled={statesLoading}
        />

        <SelectField
          label="District"
          value={district}
          placeholder="Select District"
          options={districtOptions}
          onSelect={changeDistrict}
          loading={districtsLoading}
          disabled={!stateCode || districtsLoading}
        />

        <View style={styles.field}>
          <Text style={styles.label}>Area name / location *</Text>
          <TextInput
            style={styles.input}
            value={area}
            onChangeText={setArea}
            placeholder="City, area or locality"
          />
        </View>

        <SelectField
          label="Vidhan Sabha"
          value={vidhanSabha}
          placeholder="Select Vidhan Sabha"
          options={assemblyOptions}
          onSelect={value => {
            setVidhanSabha(value);
            setReporters([]);
            setReporterId('');
          }}
          loading={assembliesLoading}
          disabled={!districtCode || assembliesLoading}
        />

        <SelectField
          label="Parishad"
          value={parishad}
          placeholder="Select Parishad"
          options={parishadOptions}
          onSelect={value => {
            setParishad(value);
            setReporters([]);
            setReporterId('');
          }}
          disabled={!district}
        />

        <View style={styles.reporterBox}>
          <Text style={styles.reporterTitle}>Assigned Reporter</Text>

          <Text style={styles.reporterText}>
            {reportersLoading
              ? 'Finding registered reporter...'
              : reporters[0]
                ? `${reporters[0].name}${
                    reporters[0].reporterId
                      ? ` (${reporters[0].reporterId})`
                      : ''
                  }`
                : state && district && vidhanSabha && parishad
                  ? 'No admin-added reporter found for this location.'
                  : 'Select State, District, Vidhan Sabha and Parishad to find the area reporter.'}
          </Text>

          {reporters.length > 1 && (
            <Text style={styles.smallNote}>
              More than one reporter is registered. The first matching
              reporter is assigned automatically.
            </Text>
          )}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Grievance title *</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Briefly describe the issue"
            maxLength={180}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Grievance description *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe the problem and its impact"
            multiline
            textAlignVertical="top"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>
            Upload supporting image (optional)
          </Text>

          <TouchableOpacity
            style={styles.imageButton}
            onPress={pickImage}
          >
            <Text style={styles.imageButtonText}>
              {image ? 'Change Image' : '+ Choose Supporting Image'}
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
              </Text>
              <TouchableOpacity onPress={() => setImage(null)}>
                <Text style={styles.removeImage}>Remove image</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {!!error && <Text style={styles.error}>{error}</Text>}
        {!!success && <Text style={styles.success}>{success}</Text>}

        <TouchableOpacity
          style={[
            styles.submitButton,
            (busy || statesLoading) && styles.disabledButton,
          ]}
          onPress={submitGrievance}
          disabled={busy || statesLoading}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>Submit Grievance</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.note}>
          Your grievance will be visible publicly only after admin approval.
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
  field: {
    marginBottom: 17,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#252525',
    marginBottom: 8,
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
  textArea: {
    minHeight: 145,
  },
  dropdown: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownText: {
    color: '#222',
    fontSize: 15,
  },
  placeholder: {
    color: '#999',
    fontSize: 15,
  },
  arrow: {
    color: '#777',
    fontSize: 12,
  },
  disabled: {
    backgroundColor: '#f0f0f0',
    opacity: 0.6,
  },
  reporterBox: {
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 8,
    padding: 13,
    marginBottom: 18,
    backgroundColor: '#fafafa',
  },
  reporterTitle: {
    fontWeight: 'bold',
    color: '#222',
    fontSize: 14,
  },
  reporterText: {
    marginTop: 7,
    color: '#555',
    lineHeight: 20,
  },
  smallNote: {
    fontSize: 12,
    color: '#888',
    marginTop: 7,
  },
  imageButton: {
    borderWidth: 1,
    borderColor: '#c62828',
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
  },
  imageButtonText: {
    color: '#c62828',
    fontWeight: 'bold',
  },
  previewBox: {
    marginTop: 12,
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
    marginBottom: 12,
  },
  success: {
    color: '#166534',
    backgroundColor: '#dcfce7',
    padding: 12,
    borderRadius: 7,
    marginBottom: 12,
    lineHeight: 20,
  },
  submitButton: {
    backgroundColor: '#172b4d',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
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
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  optionText: {
    fontSize: 15,
    color: '#222',
  },
  selected: {
    color: '#c62828',
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#888',
    paddingVertical: 15,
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
