import type { ReactNode } from "react";
import styles from "./SectionView.module.css";

// Общие блоки режима просмотра разделов карточки: заголовок с действием,
// сетка «подпись над значением» и строки коллекций.

/** Заголовок раздела; действие («Редактировать», «Добавить …») стоит справа и скрыто в редакторе. */
export function SectionHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.heading}>
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

/** Значение или приглушённый текст об отсутствии («Не указано» и т. п.). */
export function ValueOr({
  value,
  fallback,
}: {
  value: ReactNode;
  fallback: string;
}) {
  return value === null || value === undefined || value === "" ? (
    <span className={styles.missing}>{fallback}</span>
  ) : (
    <>{value}</>
  );
}

type DetailItem = {
  key: string;
  label: string;
  children: ReactNode;
  /** Значение во всю ширину (например, собранный адрес). */
  wide?: boolean;
};

/** Поля раздела: подпись над значением, до трёх колонок. */
export function Details({ items }: { items: DetailItem[] }) {
  return (
    <dl className={styles.details}>
      {items.map(({ key, label, children, wide }) => (
        <div key={key} className={wide ? styles.wide : undefined}>
          <dt className={styles.label}>{label}</dt>
          <dd className={styles.value}>{children}</dd>
        </div>
      ))}
    </dl>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className={styles.empty}>{children}</p>;
}

export function RecordList({ children }: { children: ReactNode }) {
  return <ul className={styles.records}>{children}</ul>;
}

type RecordMeta = {
  label: string;
  value: ReactNode;
  fallback: string;
};

/** Строка коллекции: заголовок, мета-строка «подпись значение · …» и нейтральный тег справа. */
export function RecordRow({
  title,
  tag,
  meta,
}: {
  title: ReactNode;
  tag: string;
  meta: RecordMeta[];
}) {
  return (
    <li className={styles.record}>
      <div className={styles.recordMain}>
        <h3 className={styles.recordTitle}>{title}</h3>
        <p className={styles.recordMeta}>
          {meta.map(({ label, value, fallback }) => (
            <span key={label} className={styles.metaItem}>
              {label}{" "}
              <span className={styles.metaValue}>
                <ValueOr value={value} fallback={fallback} />
              </span>
            </span>
          ))}
        </p>
      </div>
      <span className={styles.tag}>{tag}</span>
    </li>
  );
}
