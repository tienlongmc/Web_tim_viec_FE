import { AutoComplete, Button, Input, TreeSelect } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { useEffect, useRef, useState } from "react";
import { fetchSuggestions } from "@/config/queries";
import { LOCATION_TREE } from "@/config/job-options";
import type { IJobSuggest } from "@/types/backend";

interface IProps {
  defaultQ?: string;
  defaultLoc?: string[];
  onSearch: (q: string, loc: string[]) => void;
}

const LOCATION_TREE_DATA = LOCATION_TREE.map((r) => ({
  title: r.label,
  value: r.value,
  children: r.children.map((c) => ({ title: c.label, value: c.value })),
}));

/** Ô tìm kiếm: từ khóa (có gợi ý) + địa điểm nhiều cấp (miền > tỉnh) */
const JobSearchBox = ({ defaultQ = "", defaultLoc, onSearch }: IProps) => {
  const locKey = (defaultLoc ?? []).join(",");
  const [q, setQ] = useState(defaultQ);
  const [loc, setLoc] = useState<string[]>(defaultLoc ?? []);
  const [options, setOptions] = useState<{ value: string; label: string }[]>([]);
  const timer = useRef<number>();
  const reqId = useRef(0);

  useEffect(() => setQ(defaultQ), [defaultQ]);
  useEffect(() => setLoc(locKey ? locKey.split(",") : []), [locKey]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onType = (value: string) => {
    setQ(value);
    window.clearTimeout(timer.current);
    const term = value.trim();
    if (term.length < 2) {
      setOptions([]);
      return;
    }
    timer.current = window.setTimeout(async () => {
      const id = ++reqId.current;
      const items = await fetchSuggestions(term).catch(() => [] as IJobSuggest[]);
      if (id !== reqId.current) return; // bỏ kết quả cũ
      const uniq = [...new Set(items.map((i) => i.name))];
      setOptions(uniq.map((name) => ({ value: name, label: name })));
    }, 300);
  };

  const submit = (value = q) => onSearch(value.trim(), loc);

  return (
    <form
      className="search-bar"
      role="search"
      data-hero="search"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <AutoComplete
        value={q}
        options={options}
        onChange={onType}
        onSelect={(v: string) => {
          setQ(v);
          submit(v);
        }}
        style={{ width: "100%" }}
      >
        <Input
          size="large"
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Vị trí, kỹ năng, công ty..."
          aria-label="Từ khóa tìm việc"
        />
      </AutoComplete>
      <TreeSelect
        size="large"
        treeData={LOCATION_TREE_DATA}
        value={loc}
        onChange={(v: string[]) => setLoc(v)}
        treeCheckable
        showCheckedStrategy={TreeSelect.SHOW_PARENT}
        placeholder="Tất cả địa điểm"
        maxTagCount={1}
        allowClear
        aria-label="Địa điểm"
        style={{ width: "100%" }}
      />
      <Button size="large" type="primary" htmlType="submit" icon={<SearchOutlined />}>
        Tìm kiếm
      </Button>
    </form>
  );
};

export default JobSearchBox;
