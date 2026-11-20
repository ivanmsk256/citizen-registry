import { RegistryCharts } from "../features/citizens/components/dashboard/RegistryCharts";
import styles from "./DashboardPage.module.css";
import content from "../shared/styles/content.module.css";
import { useEffect, type ReactNode } from "react";
import {
  ArrowRightOutlined,
  EnvironmentOutlined,
  TeamOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import { useQuery } from "@tanstack/react-query";
import { Alert } from "antd";
import { statisticsOptions } from "../features/citizens/api/citizenQueries";
import { LoadingState } from "../shared/ui/ScreenState";
import { DataErrorState } from "../features/citizens/components/DataErrorState";
import { formatNumber, pluralize } from "../shared/lib/format";

function StatCard({
  icon,
  label,
  value,
  unit,
  caption,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  unit: string;
  caption: string;
}) {
  return (
    <section className={`${content.surface} ${styles.statCard}`}>
      <div className={styles.statTop}>
        <span className={styles.metricIcon} aria-hidden="true">
          {icon}
        </span>
        <h2 className={content.sectionLabel}>{label}</h2>
      </div>
      <div className={styles.statValue}>
        {formatNumber(value)}
        <span className={styles.metricUnit}>{unit}</span>
      </div>
      <div className={styles.statCaption}>{caption}</div>
    </section>
  );
}

export default function DashboardPage() {
  const asOf = dayjs().format("YYYY-MM-DD");
  const {
    data,
    isPending: loading,
    error,
    refetch,
  } = useQuery(statisticsOptions(asOf));

  useEffect(() => {
    document.title = "Обзор реестра · Реестр граждан";
  }, []);

  if (loading) return <LoadingState />;
  if (!data)
    return <DataErrorState error={error} retry={() => void refetch()} />;

  const asOfLabel = dayjs(asOf).format("DD.MM.YYYY");

  return (
    <>
      {error && (
        <>
          <DataErrorState error={error} retry={() => void refetch()} />
          <Alert
            type="warning"
            title="Показаны ранее загруженные показатели; они могут быть устаревшими."
          />
        </>
      )}
      <div className={content.pageHeading}>
        <div>
          <h1>Обзор реестра</h1>
          <div className={content.pageMeta}>Срез на {asOfLabel}</div>
        </div>
        <Link to="/citizens" className={content.outlineAction}>
          Открыть реестр <ArrowRightOutlined />
        </Link>
      </div>
      <div className={styles.statsGrid}>
        <StatCard
          icon={<TeamOutlined />}
          label="Всего граждан"
          value={data.total}
          unit={pluralize(data.total, ["запись", "записи", "записей"])}
          caption="Все записи реестра"
        />
        <StatCard
          icon={<UserAddOutlined />}
          label="Новые записи"
          value={data.addedLast30Days}
          unit="за 30 дней"
          caption={`${dayjs(asOf).subtract(29, "day").format("DD.MM.YYYY")} — ${asOfLabel}`}
        />
        <StatCard
          icon={<EnvironmentOutlined />}
          label="Регионы России"
          value={data.regionsCount}
          unit={pluralize(data.regionsCount, ["регион", "региона", "регионов"])}
          caption="По месту проживания граждан"
        />
      </div>
      <RegistryCharts statistics={data} />
    </>
  );
}
