import type { CSSProperties } from "react";
import { Line } from "@ant-design/plots";
import { isRegionCode } from "../../model/regions";
import type { Statistics } from "../../model/schema";
import { formatNumber, pluralize } from "../../../../shared/lib/format";
import { colors } from "../../../../shared/styles/tokens";
import content from "../../../../shared/styles/content.module.css";
import styles from "./RegistryCharts.module.css";

const monthFormatter = new Intl.DateTimeFormat("ru", {
  month: "short",
  timeZone: "UTC",
});

export function RegistryCharts({ statistics }: { statistics: Statistics }) {
  const months = statistics.byMonth.map((entry) => ({
    ...entry,
    label: monthFormatter
      .format(new Date(`${entry.month}-01T00:00:00Z`))
      .replace(".", ""),
  }));
  const groups = statistics.byRegion.map((entry) => ({
    ...entry,
    // Специальные группы («За пределами России», «Регион не указан» и т. п.)
    // показываются после регионов нейтральным цветом.
    special: !isRegionCode(entry.key),
  }));
  const regions = [
    ...groups.filter((group) => !group.special),
    ...groups.filter((group) => group.special),
  ];
  const maxCount = Math.max(1, ...regions.map((item) => item.count));
  const monthlyTotal = months.reduce((sum, month) => sum + month.count, 0);

  return (
    <div className={styles.chartsGrid}>
      <section
        className={`${content.surface} ${styles.chartPanel}`}
        aria-labelledby="registrations-title"
      >
        <h2 id="registrations-title">Добавление в реестр за 6 месяцев</h2>
        <div className={styles.chartSummary}>
          <strong>{formatNumber(monthlyTotal)}</strong>
          <span>
            {pluralize(monthlyTotal, ["запись", "записи", "записей"])} за период
          </span>
        </div>
        <div
          className={styles.chartContainer}
          role="img"
          aria-label={`Добавления по месяцам: ${months.map((item) => `${item.label}: ${item.count}`).join(", ")}`}
        >
          <Line
            data={months}
            xField="label"
            yField="count"
            height={300}
            style={{ stroke: colors.primary, lineWidth: 2 }}
            area={{
              style: {
                fill: `linear-gradient(-90deg, ${colors.surface} 0%, ${colors.primary} 100%)`,
                fillOpacity: 0.18,
              },
            }}
            axis={{
              x: {
                title: false,
                tick: false,
                line: false,
                labelFill: colors.textSecondary,
                labelFontSize: 12,
                labelOpacity: 1,
              },
              y: {
                title: false,
                tick: false,
                line: false,
                labelFill: colors.textSecondary,
                labelFontSize: 12,
                labelOpacity: 1,
                grid: true,
                gridLineDash: [4, 4],
                gridStroke: colors.border,
                gridStrokeOpacity: 1,
              },
            }}
            scale={{ y: { domainMin: 0 } }}
            animate={false}
            interaction={{
              tooltip: {
                render: (
                  _event: unknown,
                  {
                    title,
                    items,
                  }: { title: string; items: { value: number }[] },
                ) => {
                  const count = items[0]?.value ?? 0;

                  return `${title}: ${count} ${pluralize(count, ["запись", "записи", "записей"])}`;
                },
              },
            }}
          />
        </div>
        <p className={styles.chartNote}>Текущий месяц — неполный</p>
      </section>
      <section
        className={`${content.surface} ${styles.chartPanel}`}
        aria-labelledby="regions-title"
      >
        <h2 id="regions-title">Проживание по регионам России</h2>
        <div className={styles.chartSummary}>
          <strong>{formatNumber(statistics.total)}</strong>
          <span>
            {pluralize(statistics.total, [
              "гражданин",
              "гражданина",
              "граждан",
            ])}{" "}
            по месту проживания
          </span>
        </div>
        <div
          className={styles.bars}
          role="img"
          aria-label={regions
            .map((item) => `${item.label}: ${item.count}`)
            .join(", ")}
        >
          {regions.map((item) => (
            <div
              key={item.key}
              className={`${styles.barRow} ${item.special ? styles.special : ""}`}
            >
              <span className={styles.barLabel} title={item.label}>
                {item.label}
              </span>
              <span className={styles.barTrack}>
                <span
                  className={styles.barFill}
                  style={
                    {
                      "--bar-share": `${(item.count / maxCount) * 100}%`,
                    } as CSSProperties
                  }
                />
              </span>
              <span className={styles.barValue}>
                {formatNumber(item.count)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
