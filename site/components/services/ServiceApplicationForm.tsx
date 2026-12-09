"use client";

import { FormEvent, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const API = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5013";
type ServiceType = "job" | "individual" | "organization";
type StateOption = {
  code: string;
  name: string;
};

type DistrictOption = {
  code: string;
  name: string;
  state_code: string;
};

const LOCATION_API = "https://india-lgd-index-api.vercel.app/v1";
const positions = [
  "Reporter",
  "District Bureau Chief",
  "State Bureau Chief",
  "Bureau Chief",
  "Senior Reporter",
  "News Anchor",
  "Video Journalist",
  "Photojournalist",
  "Sub-Editor",
  "Content Writer",
  "Social Media Executive",
  "Camera Operator",
  "Digital News Editor",
  "Other",
];
const individualServices = [
  "Logo and identity design",
  "Social media branding",
  "Personal profile promotion",
  "Digital marketing",
  "News/media coverage",
  "Promotional campaigns",
  "Other",
];
const organizationServices = [
  "Logo and identity design",
  "Corporate branding",
  "Social media management",
  "Digital marketing",
  "News/media coverage",
  "Promotional campaigns",
  "Business promotion",
  "Other",
];
const inputClass =
  "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brick dark:border-white/15 dark:bg-ink dark:text-white";

export default function ServiceApplicationForm({
  type,
}: {
  type: ServiceType;
}) {
  const router = useRouter();
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(
    null,
  );
  const [values, setValues] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [resume, setResume] = useState<File | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [references, setReferences] = useState<FileList | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [states, setStates] = useState<StateOption[]>([]);
  const [districts, setDistricts] = useState<DistrictOption[]>([]);

  const [selectedStateCode, setSelectedStateCode] = useState("");
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");
  const isJob = type === "job";
  const isIndividual = type === "individual";
  const title = isJob
    ? "Join India Voice"
    : isIndividual
      ? "Individual Branding"
      : "Organization Branding";
  const options = isIndividual ? individualServices : organizationServices;
  const endpoint = isJob
    ? "/api/community/job-applications"
    : "/api/community/branding-requests";

  useEffect(() => {
    const token = localStorage.getItem("iv_public_token");
    if (!token) {
      router.replace(
        `/login?next=${encodeURIComponent(window.location.pathname)}`,
      );
      return;
    }
    fetch(`${API}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.message || "Please login again");
        setUser(d.user);
        setValues((v) => ({
          ...v,
          fullName: d.user.name || "",
          contactName: d.user.name || "",
          email: d.user.email || "",
          officialEmail: d.user.email || "",
        }));
      })
      .catch(() => {
        localStorage.removeItem("iv_public_token");
        localStorage.removeItem("iv_public_user");
        router.replace(
          `/login?next=${encodeURIComponent(window.location.pathname)}`,
        );
      });
  }, [router]);

  useEffect(() => {
    const fetchStates = async () => {
      try {
        const response = await fetch(`${LOCATION_API}/states`);

        if (!response.ok) {
          throw new Error("Unable to load states");
        }

        const result = await response.json();
        setStates(result.data || []);
      } catch (error) {
        setLocationError("Unable to load states. Please refresh the page.");
        console.error("State API Error:", error);
      }
    };

    fetchStates();
  }, []);

  useEffect(() => {
    if (!selectedStateCode) {
      setDistricts([]);
      return;
    }

    const controller = new AbortController();

    const fetchDistricts = async () => {
      setLocationLoading(true);
      setLocationError("");

      try {
        const response = await fetch(
          `${LOCATION_API}/districts?state=${selectedStateCode}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error("Unable to load districts");
        }

        const result = await response.json();
        setDistricts(result.data || []);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          setLocationError("Unable to load districts. Please try again.");
          console.error("District API Error:", error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLocationLoading(false);
        }
      }
    };

    fetchDistricts();

    return () => controller.abort();
  }, [selectedStateCode]);

  function set(key: string, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
  }
  function toggleOption(option: string) {
    setSelected((current) =>
      current.includes(option)
        ? current.filter((x) => x !== option)
        : [...current, option],
    );
  }
  const field = (
    label: string,
    name: string,
    required = false,
    type = "text",
    placeholder = "",
  ) => (
    <label className="block text-sm font-semibold">
      {label}
      {required && <span className="text-red-500"> *</span>}
      <input
        type={type}
        required={required}
        placeholder={placeholder}
        value={values[name] || ""}
        readOnly={name == "fullName" || name == "email"}
        disabled={name == "fullName" || name == "email"}
        className={
          name == "fullName" || name == "email"
            ? `cursor-not-allowed  ${inputClass}`
            : inputClass
        }
        onChange={(e) => set(name, e.target.value)}
      />
    </label>
  );

  const stateField = (
    <label className="block text-sm font-semibold">
      State <span className="text-red-500">*</span>
      <select
        required
        className={inputClass}
        value={selectedStateCode}
        onChange={(e) => {
          const code = e.target.value;
          const state = states.find((s) => s.code === code);

          setSelectedStateCode(code);
          set("state", state?.name || "");
          set("district", "");
        }}
      >
        <option value="">Select State</option>

        {states.map((state) => (
          <option key={state.code} value={state.code}>
            {state.name}
          </option>
        ))}
      </select>
    </label>
  );

  const districtField = (
    <label className="block text-sm font-semibold">
      District <span className="text-red-500">*</span>
      <select
        required
        className={inputClass}
        value={districts.find((d) => d.name === values.district)?.code || ""}
        disabled={!selectedStateCode || locationLoading}
        onChange={(e) => {
          const district = districts.find((d) => d.code === e.target.value);

          set("district", district?.name || "");
        }}
      >
        <option value="">
          {!selectedStateCode
            ? "Select State First"
            : locationLoading
              ? "Loading Districts..."
              : "Select District"}
        </option>

        {districts.map((district) => (
          <option key={district.code} value={district.code}>
            {district.name}
          </option>
        ))}
      </select>
    </label>
  );

  const area = (label: string, name: string, required = false) => (
    <label className="block text-sm font-semibold">
      {label}
      {required && <span className="text-red-500"> *</span>}
      <textarea
        className={inputClass}
        rows={4}
        required={required}
        value={values[name] || ""}
        onChange={(e) => set(name, e.target.value)}
      />
    </label>
  );
  const section = (name: string, children: ReactNode) => (
    <section className="rounded-xl border border-line bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/5">
      <h2 className="mb-4 text-lg font-bold text-navyDeep dark:text-white">
        {name}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setError("");
    setSuccess("");
    if (!user) {
      setError("Please login before submitting.");
      return;
    }
    if (!isJob && selected.length === 0) {
      setError("Please select at least one branding service.");
      return;
    }
    if (isJob && !resume) {
      setError("Please upload your resume/CV.");
      return;
    }
    setBusy(true);
    try {
      const token = localStorage.getItem("iv_public_token");
      const payload = {
        ...values,
        ...(isJob
          ? { position: values.position }
          : { brandingType: type, services: selected }),
      };
      const body = new FormData();
      body.append("data", JSON.stringify(payload));
      if (resume) body.append("resume", resume);
      if (photo) body.append("profilePhoto", photo);
      if (references)
        Array.from(references).forEach((file) =>
          body.append("references", file),
        );
      const response = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || "Unable to submit your request");
      setSuccess(
        isJob
          ? "Your job application has been submitted successfully."
          : "Your branding request has been submitted successfully.",
      );
      form?.reset();
      setSelected([]);
      setResume(null);
      setPhoto(null);
      setReferences(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Submission failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-paper dark:bg-ink">
      <Header />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-brick dark:text-marigold">
            India Voice Services
          </p>
          <h1 className="mt-2 text-3xl font-bold text-navyDeep dark:text-white sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 text-sm text-ink/60 dark:text-white/60">
            {isJob
              ? "Apply to become a part of the India Voice media network."
              : "Tell us about your branding goals. Our team will contact you to discuss the next steps."}
          </p>
        </div>
        <form onSubmit={submit} className="space-y-5">
          {locationError && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {locationError}
            </p>
          )}
          {isJob ? (
            <>
              {section(
                "Personal Information",
                <>
                  {field("Full name", "fullName", true)}
                  {field("Email address", "email", true, "email")}
                  {field("Mobile number", "mobile", true, "tel")}
                  {field("Date of birth", "dateOfBirth", true, "date")}
                </>,
              )}
              {section(
                "Address Information",
                <>
                  {stateField}
                  {districtField}
                  {field("City", "city", true)}
                  <div className="sm:col-span-2">
                    {area("Full address", "address", true)}
                  </div>
                </>,
              )}
              {section(
                "Professional Information",
                <>
                  <label className="block text-sm font-semibold">
                    Applying for position{" "}
                    <span className="text-red-500">*</span>
                    <select
                      className={inputClass}
                      required
                      value={values.position || ""}
                      onChange={(e) => set("position", e.target.value)}
                    >
                      <option value="">Select a position</option>
                      {positions.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  {field(
                    "Current organization (optional)",
                    "currentOrganization",
                  )}
                  {field(
                    "Total experience",
                    "experience",
                    true,
                    "text",
                    "e.g. 2 years / Fresher",
                  )}
                  {field("Highest qualification", "qualification", true)}
                  {field("Specialization", "specialization")}
                  {field(
                    "Skills",
                    "skills",
                    true,
                    "text",
                    "Separate skills with commas",
                  )}
                  {field(
                    "Languages known",
                    "languages",
                    true,
                    "text",
                    "Hindi, English, etc.",
                  )}
                  <div className="sm:col-span-2">
                    {area("Previous work experience", "previousExperience")}
                  </div>
                </>,
              )}
              {section(
                "Documents",
                <>
                  <label className="block text-sm font-semibold">
                    Resume / CV (PDF, DOC, DOCX){" "}
                    <span className="text-red-500">*</span>
                    <input
                      className={inputClass}
                      type="file"
                      required
                      accept=".pdf,.doc,.docx"
                      onChange={(e) => setResume(e.target.files?.[0] || null)}
                    />
                  </label>
                  <label className="block text-sm font-semibold">
                    Profile photograph (optional)
                    <input
                      className={inputClass}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setPhoto(e.target.files?.[0] || null)}
                    />
                  </label>
                </>,
              )}
              {section(
                "Additional Information",
                <>
                  <div className="sm:col-span-2">
                    {area(
                      "Why do you want to join India Voice?",
                      "motivation",
                      true,
                    )}
                  </div>
                </>,
              )}
            </>
          ) : (
            <>
              {isIndividual
                ? section(
                    "Personal & Professional Information",
                    <>
                      {field("Full name", "fullName", true)}
                      {field("Email address", "email", true, "email")}
                      {field("Mobile number", "mobile", true, "tel")}
                      {field("City", "city", true)}
                      {stateField}
                      {districtField}
                      {field("Profession / occupation", "profession", true)}
                      {field("Personal brand name", "brandName")}
                      {field(
                        "Social media profile links",
                        "socialLinks",
                        false,
                        "text",
                        "Instagram, Facebook, LinkedIn, etc.",
                      )}
                    </>,
                  )
                : section(
                    "Organization & Contact Information",
                    <>
                      {field(
                        "Organization / company name",
                        "organizationName",
                        true,
                      )}
                      <label className="block text-sm font-semibold">
                        Organization type{" "}
                        <select
                          className={inputClass}
                          required
                          value={values.organizationType || ""}
                          onChange={(e) =>
                            set("organizationType", e.target.value)
                          }
                        >
                          <option value="">Select type</option>
                          {[
                            "Company",
                            "Business",
                            "NGO",
                            "Educational Institution",
                            "Government Organization",
                            "Other",
                          ].map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </label>
                      {field("Contact person's name", "contactName", true)}
                      {field("Designation", "designation", true)}
                      {field("Official email", "officialEmail", true, "email")}
                      {field("Mobile number", "mobile", true, "tel")}
                      {field("Website URL (optional)", "website", false, "url")}
                      {field("City", "city", true)}
                      {stateField}
                      {districtField}
                      <div className="sm:col-span-2">
                        {area("Office address", "address", true)}
                      </div>
                    </>,
                  )}
              {section(
                "Branding Requirements",
                <>
                  <div className="sm:col-span-2">
                    <p className="mb-3 text-sm text-ink/70 dark:text-white/70">
                      Select all services you are interested in{" "}
                      <span className="text-red-500">*</span>
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {options.map((option) => (
                        <label
                          key={option}
                          className="flex items-center gap-2 rounded-lg border border-line p-3 text-sm dark:border-white/10"
                        >
                          <input
                            type="checkbox"
                            checked={selected.includes(option)}
                            onChange={() => toggleOption(option)}
                          />
                          {option}
                        </label>
                      ))}
                    </div>
                  </div>
                  {field("Target audience", "targetAudience")}
                  {field("Budget range (optional)", "budget")}
                  {field(
                    isIndividual
                      ? "Preferred completion date"
                      : "Expected completion timeline",
                    "timeline",
                    false,
                    isIndividual ? "date" : "text",
                  )}
                  <div className="sm:col-span-2">
                    {area(
                      isIndividual
                        ? "Description of branding requirements"
                        : "Organization description",
                      "description",
                      true,
                    )}
                  </div>
                </>,
              )}
              {section(
                "Reference Files",
                <label className="block text-sm font-semibold sm:col-span-2">
                  Reference images/documents (optional)
                  <input
                    className={inputClass}
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                    onChange={(e) => setReferences(e.target.files)}
                  />
                  <span className="mt-1 block text-xs font-normal text-ink/50">
                    Upload relevant logos, images or documents (maximum 10 MB
                    each).
                  </span>
                </label>,
              )}
            </>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}
          {success && (
            <p
              role="status"
              className="rounded-lg bg-green-50 p-3 text-sm text-green-800"
            >
              {success}
            </p>
          )}
          <button
            disabled={busy || !user}
            className="w-full rounded-lg bg-navy px-5 py-3.5 font-bold text-white transition hover:bg-navyDeep disabled:cursor-not-allowed disabled:opacity-60 dark:bg-marigold dark:text-navyDeep"
          >
            {busy
              ? "Submitting..."
              : isJob
                ? "Submit Job Application"
                : "Submit Branding Request"}
          </button>
        </form>
      </div>
      <Footer />
    </main>
  );
}
