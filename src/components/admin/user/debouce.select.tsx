import React, { useMemo, useRef, useState } from 'react';
import { Select, Spin } from 'antd';
import type { SelectProps } from 'antd/es/select';
import debounce from 'lodash/debounce';

export interface DebounceSelectProps<ValueType = any>
    extends Omit<SelectProps<ValueType | ValueType[]>, 'options' | 'children'> {
    fetchOptions: (search: string) => Promise<ValueType[]>;
    debounceTimeout?: number;
}

/** Chữ thường, bỏ dấu tiếng Việt: "Nhà Tuyển Dụng" và "nha tuyen dung" coi là như nhau */
export const normalizeSearch = (s: string) =>
    s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();

/** Lọc tại chỗ theo nhãn đang hiển thị */
export const matchLabel = (input: string, label: React.ReactNode) =>
    normalizeSearch(typeof label === 'string' || typeof label === 'number' ? String(label) : '').includes(normalizeSearch(input));

/**
 * Ô chọn tìm trên máy chủ (công ty, vai trò...).
 * - Gõ chữ: lọc NGAY trên danh sách đang có (trước đây `filterOption={false}` nên trong lúc chờ
 *   gọi máy chủ, danh sách vẫn hiện tất cả => trông như không lọc), rồi gọi máy chủ để lấy thêm mục khớp.
 * - Kết quả về muộn (lần tải lúc bấm vào ô, hoặc lần tìm cũ) không được đè lên kết quả tìm mới nhất.
 */
export function DebounceSelect<
    ValueType extends { key?: string; label: React.ReactNode; value: string | number } = any,
>({ fetchOptions, debounceTimeout = 800, ...props }: DebounceSelectProps<ValueType>) {
    // `value` / `onChange` do Form.Item đưa vào nằm trong props và được chuyển tiếp xuống Select:
    // ô chọn hiện đúng giá trị đang có của form (trước đây `value` bị bỏ nên ô luôn trống khi sửa).
    const [fetching, setFetching] = useState(false);
    const [options, setOptions] = useState<ValueType[]>([]);
    const fetchRef = useRef(0);

    /** Gọi máy chủ; chỉ nhận kết quả của lần gọi mới nhất */
    const load = useMemo(() => (search: string) => {
        fetchRef.current += 1;
        const fetchId = fetchRef.current;
        setFetching(true);
        fetchOptions(search).then((newOptions) => {
            if (fetchId !== fetchRef.current) return;
            setOptions(newOptions);
            setFetching(false);
        });
    }, [fetchOptions]);

    const debounceFetcher = useMemo(() => debounce(load, debounceTimeout), [load, debounceTimeout]);

    const handleOnFocus = () => {
        // tải danh sách ban đầu khi bấm vào ô
        if (options.length > 0) return;
        load("");
    }

    const handleOnBlur = () => {
        debounceFetcher.cancel();
        fetchRef.current += 1; // bỏ kết quả đang chờ
        setFetching(false);
        setOptions([]);
    }

    return (
        <Select
            labelInValue
            filterOption={(input, option) => matchLabel(input, option?.label)}
            onSearch={debounceFetcher}
            notFoundContent={fetching ? <Spin size="small" /> : null}
            {...props}
            options={options}
            onFocus={handleOnFocus}
            onBlur={handleOnBlur}
        />
    );
}
