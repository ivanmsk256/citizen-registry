import content from "../shared/styles/content.module.css";
import styles from "./RegistryPage.module.css";
import { CitizenAvatar } from "../features/citizens/components/CitizenAvatar";
import { RegistryFilters } from "../features/citizens/components/registry/RegistryFilters";
import { useEffect } from "react";
import { Alert, Button, Empty, Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { citizenListOptions } from "../features/citizens/api/citizenQueries";
import { countryLabel } from "../features/citizens/model/countries";
import { regionLabel } from "../features/citizens/model/regions";
import { genderLabels } from "../features/citizens/model/basic";
import {
  parseListQuery,
  serializeListQuery,
} from "../features/citizens/model/listQuery";
import type { ListItem } from "../features/citizens/model/schema";
import type { CitizenListQuery } from "../features/citizens/model/listQuery";
import { formatDate, formatNumber } from "../shared/lib/format";
import { fullName } from "../features/citizens/model/presentation";
import { DataErrorState } from "../features/citizens/components/DataErrorState";

export default function RegistryPage() {
  const [params, setParams] = useSearchParams();
  const serialized = params.toString();
  const query = parseListQuery(params);
  const {
    data,
    isPending: loading,
    error,
    refetch,
  } = useQuery(citizenListOptions(query));

  const location = useLocation();
  const urlNotice = location.state?.invalidListParams === true;

  useEffect(() => {
    const current = new URLSearchParams(serialized);
    const parsed = parseListQuery(current);
    const canonical = serializeListQuery(parsed);
    const invalid = [...current].some(
      ([key, value]) =>
        ![
          "q",
          "locality",
          "region",
          "citizenship",
          "order",
          "page",
          "size",
        ].includes(key) ||
        (key === "region" && value !== parsed.region) ||
        (key === "citizenship" && value !== parsed.citizenship) ||
        (key === "order" && !["asc", "desc"].includes(value)) ||
        (key === "size" && !["25", "50"].includes(value)) ||
        (key === "page" &&
          (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value)))),
    );

    if (invalid) {
      setParams(canonical, {
        replace: true,
        state: { invalidListParams: true },
      });
    } else if (data && data.page !== parsed.page)
      setParams(serializeListQuery({ ...parsed, page: data.page }), {
        replace: true,
      });
  }, [serialized, data, setParams]);
  useEffect(() => {
    document.title = "Граждане · Реестр граждан";
  }, []);

  const changeQuery = (patch: Partial<CitizenListQuery>) =>
    setParams(serializeListQuery({ ...query, ...patch }));

  const activeFilters = [
    query.search && `Поиск: ${query.search}`,
    query.locality && `Населённый пункт: ${query.locality}`,
    query.region && regionLabel({ kind: "ru", code: query.region }),
    query.citizenship && countryLabel(query.citizenship),
  ].filter(Boolean);

  const columns: TableColumnsType<ListItem> = [
    {
      title: "Гражданин",
      key: "name",
      width: 330,
      sorter: true,
      sortOrder: query.order === "asc" ? "ascend" : "descend",
      sortDirections: ["ascend", "descend", "ascend"],
      render: (_, person) => (
        <div className={styles.personCell}>
          <CitizenAvatar citizen={person} />
          <div>
            <Link
              className={styles.personLink}
              to={`/citizens/${person.id}${serialized ? `?${serialized}` : ""}`}
            >
              {fullName(person)}
            </Link>
            <span className={styles.personMeta}>
              {person.id} ·{" "}
              {person.gender ? genderLabels[person.gender] : "Пол не указан"}
            </span>
          </div>
        </div>
      ),
    },
    {
      title: "Дата рождения",
      dataIndex: "birthDate",
      width: 150,
      className: styles.dateCell,
      render: formatDate,
    },
    {
      title: "Гражданство",
      dataIndex: "citizenshipCountryCode",
      width: 190,
      render: (value: ListItem["citizenshipCountryCode"]) =>
        countryLabel(value),
    },
    {
      title: "Регион проживания",
      dataIndex: "region",
      width: 210,
      render: (value: ListItem["region"]) => regionLabel(value),
    },
    {
      title: "В реестре с",
      dataIndex: "registeredAt",
      width: 135,
      className: styles.dateCell,
      render: formatDate,
    },
  ];

  return (
    <>
      <div className={content.pageHeading}>
        <div>
          <h1>Граждане</h1>
          <div className={content.pageMeta}>
            Всего записей: {data ? formatNumber(data.total) : "…"}
          </div>
        </div>
      </div>
      {urlNotice && (
        <Alert
          type="warning"
          title="Некорректные параметры адреса приведены к допустимым значениям."
          closable
          onClose={() => setParams(params, { replace: true, state: null })}
        />
      )}
      <div className={`${content.surface} ${styles.filtersPanel}`}>
        <RegistryFilters
          key={serialized}
          values={{
            search: query.search,
            locality: query.locality,
            region: query.region || undefined,
            citizenship: query.citizenship || undefined,
          }}
          onApply={(values) =>
            changeQuery({
              search: values.search?.trim() ?? "",
              locality: values.locality?.trim() ?? "",
              region: values.region ?? "",
              citizenship: values.citizenship ?? "",
              page: 1,
            })
          }
          onReset={() => setParams(new URLSearchParams())}
        />
      </div>
      <section
        className={`${content.surface} ${styles.registryTable}`}
        aria-labelledby="registry-list-title"
      >
        <div className={styles.tableToolbar}>
          <div>
            <h2 id="registry-list-title">Список граждан</h2>
            <span className={content.pill} aria-live="polite">
              {loading
                ? "Загрузка…"
                : data
                  ? `Найдено ${formatNumber(data.filteredTotal)} из ${formatNumber(data.total)}`
                  : "Данные недоступны"}
            </span>
          </div>
          <span className={styles.tableHint}>
            Выберите ФИО, чтобы открыть карточку
          </span>
        </div>
        {activeFilters.length > 0 && (
          <div className={styles.activeFilters}>
            {activeFilters.map((filter) => (
              <Tag className={styles.filterTag} key={String(filter)}>
                {filter}
              </Tag>
            ))}
          </div>
        )}
        {error && <DataErrorState error={error} retry={() => void refetch()} />}
        {error && data && (
          <Alert
            type="warning"
            title="Не удалось обновить список. Показаны ранее загруженные данные; они могут быть устаревшими."
          />
        )}
        {(!error || data) && (
          <Table<ListItem>
            columns={columns}
            classNames={{
              header: { cell: styles.headerCell },
              body: { row: styles.bodyRow, cell: styles.bodyCell },
              pagination: { root: styles.pagination },
            }}
            // Без данных (загрузка) — undefined: тогда Ant не рисует «пусто» под спиннером.
            dataSource={data?.items}
            rowKey="id"
            loading={loading}
            scroll={{ x: 1015 }}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    <>
                      <strong>
                        {data?.total === 0
                          ? "Реестр пуст"
                          : "Граждане не найдены"}
                      </strong>
                      <p className={styles.emptyDescription}>
                        {data?.total === 0
                          ? "В реестре пока нет записей."
                          : "Измените условия поиска или сбросьте фильтры."}
                      </p>
                      {data?.total !== 0 && (
                        <Button
                          onClick={() => setParams(new URLSearchParams())}
                        >
                          Сбросить фильтры
                        </Button>
                      )}
                    </>
                  }
                />
              ),
            }}
            pagination={{
              current: data?.page ?? query.page,
              pageSize: query.pageSize,
              total: data?.filteredTotal ?? 0,
              showSizeChanger: true,
              pageSizeOptions: [25, 50],
              showTotal: (total, range) =>
                `${range[0]}–${range[1]} из ${formatNumber(total)}`,
              placement: ["bottomEnd"],
            }}
            onChange={(pagination, _filters, sorter, extra) => {
              if (extra.action === "sort") {
                const value = Array.isArray(sorter) ? sorter[0] : sorter;
                changeQuery({
                  order: value.order === "descend" ? "desc" : "asc",
                  page: 1,
                });
              } else {
                const size = pagination.pageSize === 50 ? 50 : 25;
                changeQuery({
                  page: size !== query.pageSize ? 1 : (pagination.current ?? 1),
                  pageSize: size,
                });
              }
            }}
          />
        )}
      </section>
    </>
  );
}
