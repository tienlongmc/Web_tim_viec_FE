import { Button, Checkbox, Radio, Select } from "antd";
import type { IJobFilter } from "@/config/job-query";
import { CATEGORIES, EXPERIENCES, LEVELS, SALARY_RANGES, SKILLS, WORK_TYPES } from "@/config/job-options";

interface IProps {
  value: IJobFilter;
  /** Backend mới mới lọc được theo ngành nghề, kinh nghiệm, hình thức, lương thỏa thuận */
  v2: boolean;
  onChange: (patch: Partial<IJobFilter>) => void;
  onReset: () => void;
}

const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <fieldset className="filter-group" style={{ border: 0, padding: 0 }}>
    <legend className="filter-group__title">{title}</legend>
    {children}
  </fieldset>
);

/** Bộ lọc bên trái trang tìm việc (dùng lại trong Drawer trên mobile) */
const JobFilters = ({ value, v2, onChange, onReset }: IProps) => (
  <div>
    {v2 && (
      <Group title="Ngành nghề">
        <Select
          mode="multiple"
          allowClear
          style={{ width: "100%" }}
          placeholder="Tất cả ngành nghề"
          options={CATEGORIES}
          value={value.cat}
          onChange={(cat) => onChange({ cat })}
          optionFilterProp="label"
          aria-label="Ngành nghề"
        />
      </Group>
    )}
    <Group title="Kỹ năng">
      <Select
        mode="multiple"
        allowClear
        style={{ width: "100%" }}
        placeholder="Chọn kỹ năng"
        options={SKILLS}
        value={value.skills}
        onChange={(skills) => onChange({ skills })}
        optionFilterProp="label"
        aria-label="Kỹ năng"
      />
    </Group>
    <Group title="Mức lương">
      <Radio.Group value={value.salary ?? ""} onChange={(e) => onChange({ salary: e.target.value || undefined })}>
        <Radio value="">Tất cả</Radio>
        {SALARY_RANGES.filter((s) => v2 || s.value !== "negotiable").map((s) => (
          <Radio key={s.value} value={s.value}>
            {s.label}
          </Radio>
        ))}
      </Radio.Group>
    </Group>
    {v2 && (
      <Group title="Kinh nghiệm">
        <Radio.Group value={value.exp ?? ""} onChange={(e) => onChange({ exp: e.target.value || undefined })}>
          <Radio value="">Tất cả</Radio>
          {EXPERIENCES.map((s) => (
            <Radio key={s.value} value={s.value}>
              {s.label}
            </Radio>
          ))}
        </Radio.Group>
      </Group>
    )}
    <Group title="Cấp bậc">
      <Checkbox.Group options={LEVELS} value={value.level} onChange={(v) => onChange({ level: v as string[] })} />
    </Group>
    {v2 && (
      <Group title="Hình thức làm việc">
        <Checkbox.Group options={WORK_TYPES} value={value.type} onChange={(v) => onChange({ type: v as string[] })} />
      </Group>
    )}
    <Button block onClick={onReset}>
      Xóa bộ lọc
    </Button>
  </div>
);

export default JobFilters;
