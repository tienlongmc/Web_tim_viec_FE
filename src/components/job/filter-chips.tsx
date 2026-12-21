import { Button, Tag } from "antd";
import type { IJobFilter } from "@/config/job-query";
import { CATEGORIES, EXPERIENCES, LEVELS, LOCATION_TREE, SALARY_RANGES, WORK_TYPES, getLocationLabel, labelOf } from "@/config/job-options";

interface IProps {
  value: IJobFilter;
  /** false: bỏ qua các bộ lọc backend cũ không hỗ trợ */
  v2: boolean;
  onChange: (patch: Partial<IJobFilter>) => void;
  onReset: () => void;
}

interface IChip {
  key: string;
  label: string;
  remove: () => void;
}

const locLabel = (v: string) => LOCATION_TREE.find((r) => r.value === v)?.label ?? getLocationLabel(v);

/** Các bộ lọc đang bật, bấm x để bỏ từng cái (cuộn ngang trên điện thoại) */
const FilterChips = ({ value, v2, onChange, onReset }: IProps) => {
  const chips: IChip[] = [];
  const multi = (key: "loc" | "cat" | "skills" | "level" | "type", label: (v: string) => string) =>
    (value[key] ?? []).forEach((v) =>
      chips.push({ key: `${key}:${v}`, label: label(v), remove: () => onChange({ [key]: (value[key] ?? []).filter((x) => x !== v) }) })
    );
  multi("loc", locLabel);
  if (v2) multi("cat", (v) => labelOf(CATEGORIES, v));
  multi("skills", (v) => v);
  multi("level", (v) => labelOf(LEVELS, v));
  if (v2) multi("type", (v) => labelOf(WORK_TYPES, v));
  if (value.salary && (v2 || value.salary !== "negotiable"))
    chips.push({ key: "salary", label: `Lương: ${SALARY_RANGES.find((s) => s.value === value.salary)?.label ?? value.salary}`, remove: () => onChange({ salary: undefined }) });
  if (v2 && value.exp)
    chips.push({ key: "exp", label: `Kinh nghiệm: ${EXPERIENCES.find((s) => s.value === value.exp)?.label ?? value.exp}`, remove: () => onChange({ exp: undefined }) });

  if (!chips.length) return null;
  return (
    <div className="filter-chips" aria-label="Bộ lọc đang áp dụng">
      {chips.map((c) => (
        <Tag
          key={c.key}
          closable
          className="brand-tag"
          onClose={(e) => {
            e.preventDefault();
            c.remove();
          }}
        >
          {c.label}
        </Tag>
      ))}
      <Button type="link" size="small" onClick={onReset}>
        Xóa tất cả
      </Button>
    </div>
  );
};

export default FilterChips;
