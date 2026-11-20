import styles from "./ScreenState.module.css";
import content from "../styles/content.module.css";
import { Skeleton } from "antd";

export function LoadingState() {
  return (
    <div
      className={`${content.surface} ${styles.loadingSurface}`}
      role="status"
      aria-label="Загрузка данных"
    >
      <Skeleton active paragraph={{ rows: 7 }} />
    </div>
  );
}
