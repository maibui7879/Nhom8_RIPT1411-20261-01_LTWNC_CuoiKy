"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  ExternalLink,
  KeyRound,
  Loader2,
  Pencil,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { usersApi } from "@/features/users/api";
import type { UserGender, UserProfile } from "@/features/users/types";
import { ApiClientError } from "@/lib/api-client";
import { uploadAvatarImage } from "@/lib/cloudinary/avatar-image";
import { roleLabels } from "@/route/dashboard";
import { paths } from "@/route/paths";
import { useAuthStore } from "@/store/auth-store";
import { useAlertModal } from "@/components/modals/alert-modal";
import { toast } from "@/components/shared/toast";

function formatDateVi(iso: string | null | undefined): string {
  if (!iso) return "Chưa cập nhật";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
}

function formatDateInput(iso: string | null | undefined): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

const GENDER_LABELS: Record<UserGender, string> = {
  MALE: "Nam",
  FEMALE: "Nữ",
  OTHER: "Khác",
};

export default function ProfileClient({
  initialProfile,
}: {
  initialProfile: UserProfile | null;
}) {
  const { refreshSession } = useAuth();
  const [profile, setProfile] = useState(initialProfile);
  const [loading, setLoading] = useState(!initialProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { confirm } = useAlertModal();

  // Form state khi bật chế độ chỉnh sửa
  const [displayName, setDisplayName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState<UserGender | "">("");
  const [bio, setBio] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  // Đổi mật khẩu
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const syncFormFromProfile = useCallback((data: UserProfile) => {
    setDisplayName(data.displayName ?? "");
    setFirstName(data.firstName ?? "");
    setLastName(data.lastName ?? "");
    setPhoneNumber(data.phoneNumber ?? "");
    setDateOfBirth(formatDateInput(data.dateOfBirth));
    setGender(data.gender ?? "");
    setBio(data.bio ?? "");
    setGithubUrl(data.githubUrl ?? "");
    setLinkedinUrl(data.linkedinUrl ?? "");
    setAvatarUrl(data.avatarUrl ?? null);
  }, []);

  useEffect(() => {
    if (initialProfile) return;
    let active = true;
    (async () => {
      try {
        const res = await usersApi.getProfile();
        if (!active) return;
        setProfile(res.data);
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof ApiClientError
            ? err.message
            : "Không thể tải thông tin hồ sơ.",
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [initialProfile]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMessage("Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("Dung lượng ảnh đại diện tối đa 5 MB.");
      return;
    }

    setUploadingAvatar(true);
    setErrorMessage(null);
    try {
      const secureUrl = await uploadAvatarImage(file);
      setAvatarUrl(secureUrl);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Không thể tải ảnh đại diện lên Cloudinary.",
      );
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const validateProfileForm = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!firstName.trim()) {
      nextErrors.firstName = "Vui lòng nhập họ và tên đệm.";
    } else if (firstName.trim().length > 50) {
      nextErrors.firstName = "Họ và tên đệm tối đa 50 ký tự.";
    }

    if (!lastName.trim()) {
      nextErrors.lastName = "Vui lòng nhập tên chính.";
    } else if (lastName.trim().length > 50) {
      nextErrors.lastName = "Tên chính tối đa 50 ký tự.";
    }

    if (!displayName.trim()) {
      nextErrors.displayName = "Vui lòng nhập tên hiển thị.";
    } else if (
      displayName.trim().length < 2 ||
      displayName.trim().length > 100
    ) {
      nextErrors.displayName = "Tên hiển thị phải từ 2 đến 100 ký tự.";
    }

    if (
      phoneNumber.trim() &&
      !/^[0-9+\s().-]{8,20}$/.test(phoneNumber.trim())
    ) {
      nextErrors.phoneNumber =
        "Số điện thoại không hợp lệ (8–20 chữ số, ví dụ: 0912345678).";
    }

    if (dateOfBirth) {
      const dob = new Date(dateOfBirth);
      if (Number.isNaN(dob.getTime()) || dob > new Date()) {
        nextErrors.dateOfBirth = "Ngày sinh không được lớn hơn ngày hiện tại.";
      }
    }

    if (bio.trim().length > 500) {
      nextErrors.bio = "Giới thiệu bản thân tối đa 500 ký tự.";
    }

    // Không bắt buộc; chỉ kiểm tra định dạng khi người dùng có nhập
    const gh = githubUrl.trim();
    if (gh && !/^https?:\/\/.+\..+/.test(gh)) {
      nextErrors.githubUrl =
        "Liên kết GitHub không hợp lệ (ví dụ: https://github.com/ten-nguoi-dung).";
    }

    const li = linkedinUrl.trim();
    if (li && !/^https?:\/\/.+\..+/.test(li)) {
      nextErrors.linkedinUrl =
        "Liên kết LinkedIn không hợp lệ (ví dụ: https://linkedin.com/in/ten-nguoi-dung).";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setErrorMessage(null);
    if (!validateProfileForm()) {
      return;
    }

    const accepted = await confirm({
      title: "Lưu thay đổi hồ sơ?",
      message:
        "Thông tin hồ sơ cá nhân của bạn sẽ được cập nhật trên hệ thống.",
      confirmLabel: "Lưu thay đổi",
      cancelLabel: "Hủy",
    });
    if (!accepted) return;

    setSaving(true);
    try {
      const latest = await usersApi.getProfile();
      const updated = await usersApi.updateProfile({
        expectedVersion: latest.data.version,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        displayName: displayName.trim(),
        phoneNumber: phoneNumber.trim() || null,
        dateOfBirth: dateOfBirth || null,
        gender: gender || null,
        bio: bio.trim() || null,
        githubUrl: githubUrl.trim() || null,
        linkedinUrl: linkedinUrl.trim() || null,
        avatarUrl,
      });

      setProfile(updated.data);
      syncFormFromProfile(updated.data);
      setFieldErrors({});
      setIsEditing(false);
      await refreshSession();
      useAuthStore.setState((prev) =>
        prev.session
          ? {
              session: {
                ...prev.session,
                user: {
                  ...prev.session.user,
                  displayName: updated.data.displayName,
                  avatarUrl: updated.data.avatarUrl,
                },
              },
            }
          : prev,
      );
      toast.success("Đã cập nhật hồ sơ thành công.");
    } catch (err) {
      if (err instanceof ApiClientError) {
        const parsedFieldErrors: Record<string, string> = {};
        const detailMessages: string[] = [];

        if (Array.isArray(err.details)) {
          for (const item of err.details as Array<{
            field?: string;
            property?: string;
            message?: string;
            constraints?: Record<string, string>;
          }>) {
            const key = item.field ?? item.property;
            const msg =
              item.message ??
              (item.constraints
                ? Object.values(item.constraints)[0]
                : undefined);
            if (key && msg) parsedFieldErrors[key] = msg;
            if (msg) detailMessages.push(msg);
          }
        } else if (err.details && typeof err.details === "object") {
          for (const [key, val] of Object.entries(
            err.details as Record<string, unknown>,
          )) {
            const msg = Array.isArray(val)
              ? String(val[0])
              : typeof val === "string"
                ? val
                : null;
            if (msg) {
              parsedFieldErrors[key] = msg;
              detailMessages.push(msg);
            }
          }
        }

        if (Object.keys(parsedFieldErrors).length > 0) {
          setFieldErrors(parsedFieldErrors);
        }

        const msg =
          detailMessages.length > 0
            ? detailMessages.join(" • ")
            : err.message || "Dữ liệu cập nhật chưa hợp lệ.";

        if (Object.keys(parsedFieldErrors).length === 0) {
          setErrorMessage(msg);
        }
        toast.error(msg);
      } else {
        const msg = "Cập nhật hồ sơ thất bại. Vui lòng thử lại.";
        setErrorMessage(msg);
        toast.error(msg);
      }
    } finally {
      setSaving(false);
    }
  };
  const handleCancelEdit = () => {
    if (profile) syncFormFromProfile(profile);
    setErrorMessage(null);
    setIsEditing(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError("Mật khẩu mới phải có tối thiểu 8 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Mật khẩu xác nhận không trùng khớp.");
      return;
    }

    const accepted = await confirm({
      title: "Đổi mật khẩu?",
      message: "Bạn có chắc chắn muốn cập nhật mật khẩu mới cho tài khoản này?",
      confirmLabel: "Đổi mật khẩu",
      cancelLabel: "Hủy",
      variant: "warning",
    });
    if (!accepted) return;

    setPasswordSaving(true);
    try {
      await usersApi.updatePassword({ currentPassword, newPassword });
      setShowPasswordModal(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Đã đổi mật khẩu thành công.");
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mật khẩu hiện tại.";
      setPasswordError(msg);
      toast.error(msg);
    } finally {
      setPasswordSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[360px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#00738c]" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-lg border border-[#e7edf1] bg-white p-6 text-sm text-[#a02236]">
        {errorMessage ?? "Không thể hiển thị hồ sơ."}
      </div>
    );
  }

  const displayedAvatar = isEditing ? avatarUrl : profile.avatarUrl;

  return (
    <div className="profile-page mx-auto max-w-5xl space-y-6 pb-10 text-[#192b3c]">
      {/* Tiêu đề & Nút chuyển chế độ Xem / Sửa */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#e7edf1] bg-white px-6 py-5">
        <div>
          <p className="text-xs text-[#637381]">Tài khoản cá nhân</p>
          <h1 className="mt-1 text-2xl font-semibold text-[#192b3c]">
            {isEditing ? "Chỉnh sửa hồ sơ cá nhân" : "Hồ sơ cá nhân"}
          </h1>
          {!isEditing && (
            <p className="mt-1 text-sm text-[#637381]">
              Quản lý thông tin cá nhân và bảo mật tài khoản.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={paths.userProfile(profile.id)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#d5e3ea] bg-white px-3.5 py-2 text-xs font-medium text-[#006b84] hover:bg-[#f1f6f8]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Xem trang công khai</span>
          </Link>

          {!isEditing && (
            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                syncFormFromProfile(profile);
                setIsEditing(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#00738c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#005f74]"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Chỉnh sửa hồ sơ</span>
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-[#f2c6cc] bg-[#fdf2f4] px-4 py-3 text-xs font-medium text-[#a02236]"
        >
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Cột trái: Ảnh đại diện & Tóm tắt tài khoản */}
        <div className="space-y-5">
          <div className="profile-identity-card rounded-lg border border-[#e7edf1] bg-white p-6">
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                {displayedAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={displayedAvatar}
                    alt={profile.displayName}
                    className="h-24 w-24 rounded-full border border-[#d5e3ea] object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full border border-[#c5e5ec] bg-[#def2f5] text-2xl font-semibold text-[#00687e]">
                    {(profile.displayName || profile.email)
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                )}

                {isEditing && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingAvatar}
                      onClick={() => fileInputRef.current?.click()}
                      title="Tải ảnh đại diện mới"
                      className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border border-white bg-[#00738c] text-white shadow-xs hover:bg-[#005f74] disabled:opacity-60"
                    >
                      {uploadingAvatar ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Camera className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </>
                )}
              </div>

              <h2 className="mt-3.5 text-base font-semibold text-[#192b3c]">
                {profile.displayName}
              </h2>
              <p className="mt-0.5 text-xs text-[#637381]">{profile.email}</p>

              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <span className="rounded bg-[#e1f4f7] px-2.5 py-1 text-xs font-medium text-[#00657d]">
                  {roleLabels[profile.role]}
                </span>
                <span className="rounded bg-[#e2f5f1] px-2.5 py-1 text-xs font-medium text-[#216b5c]">
                  {profile.status === "ACTIVE" ? "Đang hoạt động" : "Tạm khóa"}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-[#eef2f5] pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#637381]">Ngày tham gia</span>
                <span className="font-medium text-[#192b3c]">
                  {formatDateVi(profile.createdAt)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#637381]">Cập nhật lần cuối</span>
                <span className="font-medium text-[#192b3c]">
                  {formatDateVi(profile.updatedAt)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#637381]">Xác thực email</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#216b5c]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {profile.emailVerified ? "Đã xác thực" : "Chưa xác thực"}
                </span>
              </div>
            </div>
          </div>

          {/* Bảo mật tài khoản */}
          <div className="profile-security-card rounded-lg border border-[#e7edf1] bg-white p-5">
            <h3 className="text-sm font-semibold text-[#192b3c]">
              Bảo mật tài khoản
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#637381]">
              Cập nhật mật khẩu định kỳ để bảo vệ tài khoản học tập và giảng
              dạy.
            </p>
            <button
              type="button"
              onClick={() => {
                setPasswordError(null);
                setShowPasswordModal(true);
              }}
              className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#d5e3ea] bg-[#f8fbfc] px-3.5 py-2 text-xs font-medium text-[#192b3c] hover:bg-[#eef6f9]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#00738c]" />
              <span>Đổi mật khẩu</span>
            </button>
          </div>
        </div>

        {/* Cột phải: Nội dung Xem hồ sơ hoặc Form Chỉnh sửa */}
        <div className="lg:col-span-2">
          {!isEditing ? (
            <div className="profile-details-card space-y-6 rounded-lg border border-[#e7edf1] bg-white p-6">
              <div>
                <h3 className="border-b border-[#eef2f5] pb-3 text-base font-semibold text-[#192b3c]">
                  Thông tin cơ bản
                </h3>
                <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                  <div className="profile-duplicate-name sm:col-span-2">
                    <dt className="text-xs text-[#637381]">Họ và tên</dt>
                    <dd className="mt-1 font-medium text-[#192b3c]">
                      {[profile.firstName, profile.lastName]
                        .filter(Boolean)
                        .join(" ") || "Chưa cập nhật"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#637381]">Tên hiển thị</dt>
                    <dd className="mt-1 font-medium text-[#192b3c]">
                      {profile.displayName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#637381]">Email đăng nhập</dt>
                    <dd className="mt-1 font-medium text-[#192b3c]">
                      {profile.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#637381]">Số điện thoại</dt>
                    <dd className="mt-1 font-medium text-[#192b3c]">
                      {profile.phoneNumber || "Chưa cập nhật"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#637381]">Ngày sinh</dt>
                    <dd className="mt-1 font-medium text-[#192b3c]">
                      {formatDateVi(profile.dateOfBirth)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#637381]">Giới tính</dt>
                    <dd className="mt-1 font-medium text-[#192b3c]">
                      {profile.gender
                        ? GENDER_LABELS[profile.gender]
                        : "Chưa cập nhật"}
                    </dd>
                  </div>
                </dl>
              </div>

              <div>
                <h3 className="border-b border-[#eef2f5] pb-3 text-base font-semibold text-[#192b3c]">
                  Giới thiệu bản thân
                </h3>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#425563]">
                  {profile.bio || "Chưa có nội dung giới thiệu bản thân."}
                </p>
              </div>

              <div>
                <h3 className="border-b border-[#eef2f5] pb-3 text-base font-semibold text-[#192b3c]">
                  Liên kết hồ sơ
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
                  <div>
                    <span className="block text-xs text-[#637381]">
                      Hồ sơ GitHub
                    </span>
                    {profile.githubUrl ? (
                      <a
                        href={profile.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 font-medium text-[#006b84] hover:underline"
                      >
                        <span className="truncate">{profile.githubUrl}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    ) : (
                      <span className="mt-1 block text-xs text-[#81909d]">
                        Chưa liên kết
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="block text-xs text-[#637381]">
                      Hồ sơ LinkedIn
                    </span>
                    {profile.linkedinUrl ? (
                      <a
                        href={profile.linkedinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 font-medium text-[#006b84] hover:underline"
                      >
                        <span className="truncate">{profile.linkedinUrl}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    ) : (
                      <span className="mt-1 block text-xs text-[#81909d]">
                        Chưa liên kết
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSaveProfile}
              className="space-y-5 rounded-lg border border-[#e7edf1] bg-white p-6"
            >
              <h2 className="text-base font-semibold text-[#192b3c]">
                Cập nhật thông tin hồ sơ
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="firstName"
                    className="block text-xs font-medium text-[#192b3c]"
                  >
                    Họ và tên đệm <span className="text-[#a02236]">*</span>
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      if (fieldErrors.firstName) {
                        setFieldErrors((prev) => ({ ...prev, firstName: "" }));
                      }
                    }}
                    placeholder="Ví dụ: Nguyễn Văn"
                    className={`w-full rounded-md border bg-white px-3 py-2 text-sm text-[#192b3c] outline-none ${
                      fieldErrors.firstName
                        ? "border-[#a02236]"
                        : "border-[#c7d5df] focus:border-[#00738c]"
                    }`}
                  />
                  {fieldErrors.firstName && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#a02236]"
                    >
                      {fieldErrors.firstName}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="lastName"
                    className="block text-xs font-medium text-[#192b3c]"
                  >
                    Tên chính <span className="text-[#a02236]">*</span>
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      if (fieldErrors.lastName) {
                        setFieldErrors((prev) => ({ ...prev, lastName: "" }));
                      }
                    }}
                    placeholder="Ví dụ: An"
                    className={`w-full rounded-md border bg-white px-3 py-2 text-sm text-[#192b3c] outline-none ${
                      fieldErrors.lastName
                        ? "border-[#a02236]"
                        : "border-[#c7d5df] focus:border-[#00738c]"
                    }`}
                  />
                  {fieldErrors.lastName && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#a02236]"
                    >
                      {fieldErrors.lastName}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="displayName"
                    className="block text-xs font-medium text-[#192b3c]"
                  >
                    Tên hiển thị <span className="text-[#a02236]">*</span>
                  </label>
                  <input
                    id="displayName"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-md border border-[#c7d5df] bg-white px-3 py-2 text-sm text-[#192b3c] outline-none focus:border-[#00738c]"
                  />
                  {fieldErrors.displayName && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#a02236]"
                    >
                      {fieldErrors.displayName}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#425563]">
                    Email đăng nhập
                  </label>
                  <input
                    type="email"
                    value={profile.email}
                    readOnly
                    tabIndex={-1}
                    title="Email đăng nhập cố định, không thể thay đổi"
                    className="w-full cursor-not-allowed select-none rounded-md border border-[#d7e2e8] bg-[#f1f5f8] px-3 py-2 text-sm text-[#637381] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="phoneNumber"
                    className="block text-xs font-medium text-[#192b3c]"
                  >
                    Số điện thoại
                  </label>
                  <input
                    id="phoneNumber"
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="0912345678"
                    className="w-full rounded-md border border-[#c7d5df] bg-white px-3 py-2 text-sm text-[#192b3c] outline-none focus:border-[#00738c]"
                  />
                  {fieldErrors.phoneNumber && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#a02236]"
                    >
                      {fieldErrors.phoneNumber}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="dateOfBirth"
                    className="block text-xs font-medium text-[#192b3c]"
                  >
                    Ngày sinh
                  </label>
                  <input
                    id="dateOfBirth"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full rounded-md border border-[#c7d5df] bg-white px-3 py-2 text-sm text-[#192b3c] outline-none focus:border-[#00738c]"
                  />
                  {fieldErrors.dateOfBirth && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#a02236]"
                    >
                      {fieldErrors.dateOfBirth}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="gender"
                    className="block text-xs font-medium text-[#192b3c]"
                  >
                    Giới tính
                  </label>
                  <select
                    id="gender"
                    value={gender}
                    onChange={(e) =>
                      setGender(e.target.value as UserGender | "")
                    }
                    className="w-full rounded-md border border-[#c7d5df] bg-white px-3 py-2 text-sm text-[#192b3c] outline-none focus:border-[#00738c]"
                  >
                    <option value="">Chọn giới tính</option>
                    <option value="MALE">Nam</option>
                    <option value="FEMALE">Nữ</option>
                    <option value="OTHER">Khác</option>
                  </select>
                  {fieldErrors.gender && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#a02236]"
                    >
                      {fieldErrors.gender}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="bio"
                  className="block text-xs font-medium text-[#192b3c]"
                >
                  Giới thiệu bản thân
                </label>
                <textarea
                  id="bio"
                  rows={4}
                  maxLength={500}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Chia sẻ ngắn gọn về kinh nghiệm học tập, giảng dạy hoặc lĩnh vực bạn quan tâm..."
                  className="w-full rounded-md border border-[#c7d5df] bg-white p-3 text-sm text-[#192b3c] outline-none focus:border-[#00738c]"
                />
                {fieldErrors.bio && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-[#a02236]"
                  >
                    {fieldErrors.bio}
                  </p>
                )}
                <div className="text-right text-xs text-[#637381]">
                  {bio.length} / 500 ký tự
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="githubUrl"
                    className="block text-xs font-medium text-[#192b3c]"
                  >
                    Hồ sơ GitHub
                  </label>
                  <input
                    id="githubUrl"
                    type="text"
                    value={githubUrl}
                    onChange={(e) => {
                      setGithubUrl(e.target.value);
                      if (fieldErrors.githubUrl) {
                        setFieldErrors((prev) => ({ ...prev, githubUrl: "" }));
                      }
                    }}
                    placeholder="https://github.com/ten-nguoi-dung"
                    className={`w-full rounded-md border bg-white px-3 py-2 text-sm text-[#192b3c] outline-none ${
                      fieldErrors.githubUrl
                        ? "border-[#a02236]"
                        : "border-[#c7d5df] focus:border-[#00738c]"
                    }`}
                  />
                  {fieldErrors.githubUrl && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#a02236]"
                    >
                      {fieldErrors.githubUrl}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="linkedinUrl"
                    className="block text-xs font-medium text-[#192b3c]"
                  >
                    Hồ sơ LinkedIn
                  </label>
                  <input
                    id="linkedinUrl"
                    type="text"
                    value={linkedinUrl}
                    onChange={(e) => {
                      setLinkedinUrl(e.target.value);
                      if (fieldErrors.linkedinUrl) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          linkedinUrl: "",
                        }));
                      }
                    }}
                    placeholder="https://linkedin.com/in/ten-nguoi-dung"
                    className={`w-full rounded-md border bg-white px-3 py-2 text-sm text-[#192b3c] outline-none ${
                      fieldErrors.linkedinUrl
                        ? "border-[#a02236]"
                        : "border-[#c7d5df] focus:border-[#00738c]"
                    }`}
                  />
                  {fieldErrors.linkedinUrl && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#a02236]"
                    >
                      {fieldErrors.linkedinUrl}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#eef2f5] pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleCancelEdit}
                  className="rounded-md border border-[#d5e3ea] bg-white px-4 py-2 text-xs font-medium text-[#425563] hover:bg-[#f4f7f9]"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingAvatar}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#00738c] px-5 py-2 text-xs font-semibold text-white hover:bg-[#005f74] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Lưu thay đổi</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Hộp thoại đổi mật khẩu */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#192b3c]/40 p-4">
          <div className="w-full max-w-md rounded-lg border border-[#e7edf1] bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between border-b border-[#eef2f5] pb-3">
              <h3 className="text-base font-semibold text-[#192b3c]">
                Đổi mật khẩu tài khoản
              </h3>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="text-[#637381] hover:text-[#192b3c]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#192b3c]">
                  Mật khẩu hiện tại
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-md border border-[#c7d5df] px-3 py-2 text-sm outline-none focus:border-[#00738c]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#192b3c]">
                  Mật khẩu mới
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-md border border-[#c7d5df] px-3 py-2 text-sm outline-none focus:border-[#00738c]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#192b3c]">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-md border border-[#c7d5df] px-3 py-2 text-sm outline-none focus:border-[#00738c]"
                />
              </div>

              {passwordError && (
                <p className="rounded bg-[#fdf2f4] px-3 py-2 text-xs text-[#a02236]">
                  {passwordError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="rounded-md border border-[#d5e3ea] px-4 py-2 text-xs font-medium text-[#425563]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#00738c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#005f74] disabled:opacity-60"
                >
                  {passwordSaving && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Xác nhận đổi mật khẩu</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
