import { useEffect, useState } from "react";
import axios from "axios";
import api from "../api/axios";
import {
  User,
  Mail,
  Phone,
  Building2,
  Briefcase,
  Calendar,
  Camera,
  Save,
  Loader2,
} from "lucide-react";


export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    department: "",
    designation: "",
    bio: "",
    joining_date: "",
  });



  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get("/accounts/my_profile_view/", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("access")}`,
        },
      });

      const data = response.data;

      setProfile(data);

      setForm({
        first_name: data.first_name || "",
        last_name: data.last_name || "",
        email: data.email || "",
        phone: data.phone || "",
        department: data.department || "",
        designation: data.designation || "",
        bio: data.bio || "",
        joining_date: data.joining_date || "",
      });

      setImagePreview(data.profile_image || "");
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to load your profile."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        if (key === "joining_date" && !value) return;
        formData.append(key, value);
      });

      if (selectedImage) {
        formData.append("profile_image", selectedImage);
      }

      const response = await api.patch("/accounts/my_profile_view/", formData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("access")}`,
        },
      });

      const updatedProfile = response.data.profile;

      setProfile(updatedProfile);
      setSelectedImage(null);
      setImagePreview(updatedProfile.profile_image || "");

      setForm({
        first_name: updatedProfile.first_name || "",
        last_name: updatedProfile.last_name || "",
        email: updatedProfile.email || "",
        phone: updatedProfile.phone || "",
        department: updatedProfile.department || "",
        designation: updatedProfile.designation || "",
        bio: updatedProfile.bio || "",
        joining_date: updatedProfile.joining_date || "",
      });

      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      const data = err.response?.data;

      setError(
        typeof data === "object"
          ? Object.entries(data)
              .map(([field, messages]) =>
                `${field}: ${
                  Array.isArray(messages) ? messages.join(", ") : messages
                }`
              )
              .join(" | ")
          : "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-2 text-slate-600">
        <Loader2 className="animate-spin" />
        Loading your profile...
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="m-6 rounded-xl bg-red-50 p-4 text-red-700">
        {error}
      </div>
    );
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100";

  const labelClass =
    "mb-2 block text-sm font-medium text-slate-700";

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">

        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            My Profile
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            View and manage your personal information.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-100 bg-slate-50 px-6 py-6 sm:px-8">
            <div className="flex flex-col items-center gap-5 sm:flex-row">

              <div className="relative">
                <div className="flex size-28 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-slate-200 shadow-sm">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User size={48} className="text-slate-500" />
                  )}
                </div>

                <label
                  htmlFor="profile_image"
                  className="absolute bottom-0 right-0 flex size-9 cursor-pointer items-center justify-center rounded-full bg-sky-700 text-white shadow-md transition hover:bg-sky-800"
                >
                  <Camera size={17} />
                </label>

                <input
                  id="profile_image"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </div>

              <div className="text-center sm:text-left">
                <h2 className="text-xl font-bold text-slate-900">
                  {[form.first_name, form.last_name].filter(Boolean).join(" ") ||
                    profile?.username}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  @{profile?.username}
                </p>

                <span className="mt-3 inline-flex rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold capitalize text-sky-700">
                  {profile?.role}
                </span>

                <p className="mt-2 text-xs text-slate-500">
                  Click the camera icon to change your picture.
                </p>
              </div>

            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-8">

            <div className="mb-6">
              <h3 className="text-lg font-semibold text-slate-900">
                Personal Information
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Update your personal and professional details.
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
                {success}
              </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label className={labelClass}>First Name</label>
                <input
                  type="text"
                  name="first_name"
                  value={form.first_name}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter first name"
                />
              </div>

              <div>
                <label className={labelClass}>Last Name</label>
                <input
                  type="text"
                  name="last_name"
                  value={form.last_name}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter last name"
                />
              </div>

              <div>
                <label className={labelClass}>Email Address</label>
                <div className="relative">
                  <Mail
                    size={17}
                    className="absolute left-4 top-3.5 text-slate-400"
                  />
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    className={`${inputClass} pl-11`}
                    placeholder="Enter email"
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Phone Number</label>
                <div className="relative">
                  <Phone
                    size={17}
                    className="absolute left-4 top-3.5 text-slate-400"
                  />
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    className={`${inputClass} pl-11`}
                    placeholder="Enter phone number"
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Department</label>
                <div className="relative">
                  <Building2
                    size={17}
                    className="absolute left-4 top-3.5 text-slate-400"
                  />
                  <input
                    type="text"
                    name="department"
                    value={form.department}
                    onChange={handleChange}
                    className={`${inputClass} pl-11`}
                    placeholder="Enter department"
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Designation</label>
                <div className="relative">
                  <Briefcase
                    size={17}
                    className="absolute left-4 top-3.5 text-slate-400"
                  />
                  <input
                    type="text"
                    name="designation"
                    value={form.designation}
                    onChange={handleChange}
                    className={`${inputClass} pl-11`}
                    placeholder="Enter designation"
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Joining Date</label>
                <div className="relative">
                  <Calendar
                    size={17}
                    className="absolute left-4 top-3.5 text-slate-400"
                  />
                  <input
                    type="date"
                    name="joining_date"
                    value={form.joining_date}
                    onChange={handleChange}
                    className={`${inputClass} pl-11`}
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>About Me</label>
                <textarea
                  name="bio"
                  value={form.bio}
                  onChange={handleChange}
                  rows="4"
                  className={inputClass}
                  placeholder="Tell us something about yourself..."
                />
              </div>

            </div>


            <div className="mt-8 flex justify-end border-t border-slate-100 pt-6">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={17} />
                    Save Changes
                  </>
                )}
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}