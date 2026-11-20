import styles from "./RegistryFilters.module.css";
import { SearchOutlined } from "@ant-design/icons";
import { Button, Form, Input, Select } from "antd";
import { countryOptions } from "../../model/countries";
import { russianRegions } from "../../model/regions";

type Filters = {
  search: string;
  locality: string;
  region?: string;
  citizenship?: string;
};

export function RegistryFilters({
  values,
  onApply,
  onReset,
}: {
  values: Filters;
  onApply: (values: Filters) => void;
  onReset: () => void;
}) {
  const [form] = Form.useForm<Filters>();

  return (
    <Form
      form={form}
      role="search"
      aria-label="Фильтры реестра"
      className={styles.registryFilters}
      layout="vertical"
      initialValues={values}
      onFinish={onApply}
    >
      <Form.Item
        name="search"
        label="Поиск по ФИО"
        className={styles.searchFilter}
      >
        <Input
          className={styles.control}
          classNames={{ prefix: styles.searchPrefix }}
          prefix={<SearchOutlined />}
          placeholder="Фамилия, имя или отчество"
          allowClear
        />
      </Form.Item>
      <Form.Item name="locality" label="Населённый пункт">
        <Input className={styles.control} allowClear />
      </Form.Item>
      <Form.Item name="region" label="Регион проживания">
        <Select
          className={styles.control}
          allowClear
          placeholder="Все регионы"
          options={russianRegions}
        />
      </Form.Item>
      <Form.Item name="citizenship" label="Гражданство">
        <Select
          className={styles.control}
          allowClear
          placeholder="Все страны"
          options={countryOptions}
          showSearch={{ optionFilterProp: "label" }}
        />
      </Form.Item>
      <div className={styles.filterActions}>
        <Button className={styles.action} type="primary" htmlType="submit">
          Найти
        </Button>
        <Button
          className={styles.action}
          htmlType="button"
          onClick={() => {
            // Если адрес уже без условий, форма не пересоздаётся: неприменённый ввод
            // нужно сбросить здесь.
            form.resetFields();
            onReset();
          }}
        >
          Сбросить
        </Button>
      </div>
    </Form>
  );
}
