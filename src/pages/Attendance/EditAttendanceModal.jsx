import { useState, useEffect } from "react";
import api from "../../api/axios";
import { updateAttendance } from "../../api/attendance";
import {
  FormPage,
  FormSection,
  FieldRow,
  Select,
  Input,
} from "../../components/ui";

const toDateTimeLocal = (isoStr) => {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return "";
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

const EditAttendanceModal = ({ isOpen, onClose, onSuccess, record }) => {
  const [members, setMembers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [selectedMember, setSelectedMember] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("");
  const [checkInTime, setCheckInTime] = useState("");
  const [checkOutTime, setCheckOutTime] = useState("");
  const [checkInMethod, setCheckInMethod] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && record) {
      setError("");
      setSelectedMember(record.member_id || "");
      setSelectedBranch(record.branch_id || "");
      setCheckInMethod(record.check_in_method || "manual");
      setCheckInTime(toDateTimeLocal(record.check_in));
      setCheckOutTime(toDateTimeLocal(record.check_out));

      const fetchBranches = async () => {
        try {
          const branchesRes = await api.get("/branches?limit=100");
          setBranches(branchesRes.data.data?.branches || []);
        } catch (err) {
          console.error("Failed to fetch branches", err);
        }
      };
      fetchBranches();
    }
  }, [isOpen, record]);

  useEffect(() => {
    if (!isOpen || !selectedBranch) {
      setMembers([]);
      return;
    }

    let isMounted = true;
    const fetchMembers = async () => {
      setLoadingMembers(true);
      try {
        const res = await api.get(`/members?branchId=${selectedBranch}&limit=1000`);
        if (isMounted) {
          setMembers(res.data.data?.members || []);
        }
      } catch (err) {
        console.error("Failed to fetch members for branch", err);
        if (isMounted) setMembers([]);
      } finally {
        if (isMounted) setLoadingMembers(false);
      }
    };

    fetchMembers();
    return () => {
      isMounted = false;
    };
  }, [selectedBranch, isOpen]);

  const handleSubmit = async () => {
    setError("");

    if (!selectedMember || !selectedBranch || !checkInTime) {
      setError("Member, branch, and check-in time are required.");
      return;
    }

    try {
      setLoading(true);

      await updateAttendance(record.id, {
        memberId: selectedMember,
        branchId: selectedBranch,
        checkIn: new Date(checkInTime).toISOString(),
        checkOut: checkOutTime ? new Date(checkOutTime).toISOString() : null,
        checkInMethod,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update record");
    } finally {
      setLoading(false);
    }
  };

  if (!record) return null;

  const memberPlaceholder = !selectedBranch
    ? "Select a branch first"
    : loadingMembers
      ? "Loading members..."
      : members.length === 0
        ? "No members found in this branch"
        : "Select a member";

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="Edit Attendance"
      subtitle="Update attendance record details"
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel={loading ? "Saving..." : "Save Changes"}
      cancelLabel="Cancel"
      loading={loading}
      error={error}
    >
      <FormSection title="Record Details">
        <Select
          label="Branch"
          required
          value={selectedBranch}
          onChange={(e) => {
            setSelectedBranch(e.target.value);
            setSelectedMember("");
          }}
          placeholder="Select a branch"
          options={branches.map((b) => ({ value: b.id, label: b.name }))}
        />

        <Select
          label="Member"
          required
          value={selectedMember}
          onChange={(e) => setSelectedMember(e.target.value)}
          disabled={!selectedBranch || loadingMembers}
          placeholder={memberPlaceholder}
          options={members.map((m) => ({
            value: m.id,
            label: `${m.full_name}${m.phone ? ` (${m.phone})` : m.email ? ` (${m.email})` : ""}`,
          }))}
        />

        <FieldRow cols={2}>
          <Input
            label="Check In Time"
            type="datetime-local"
            required
            value={checkInTime}
            onChange={(e) => setCheckInTime(e.target.value)}
          />
          <Input
            label="Check Out Time"
            type="datetime-local"
            value={checkOutTime}
            onChange={(e) => setCheckOutTime(e.target.value)}
          />
        </FieldRow>

        <Input
          label="Method"
          value={checkInMethod}
          onChange={(e) => setCheckInMethod(e.target.value)}
          placeholder="manual"
        />
      </FormSection>
    </FormPage>
  );
};

export default EditAttendanceModal;
