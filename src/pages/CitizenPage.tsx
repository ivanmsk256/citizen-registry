import content from "../shared/styles/content.module.css";
import styles from "./CitizenPage.module.css";
import { useEffect } from "react";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { Alert, Result } from "antd";
import { Link, useLocation, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { citizenOptions } from "../features/citizens/api/citizenQueries";
import { ApiError } from "../features/citizens/api/errors";
import { DataErrorState } from "../features/citizens/components/DataErrorState";
import { CitizenCard } from "../features/citizens/components/card/CitizenCard";
import { fullName } from "../features/citizens/model/presentation";
import { LoadingState } from "../shared/ui/ScreenState";

export default function CitizenPage() {
  const { id = "" } = useParams();
  const { search } = useLocation();
  const {
    data,
    isPending: loading,
    error,
    refetch,
  } = useQuery(citizenOptions(id));

  const returnParams = new URLSearchParams(search);
  returnParams.delete("section");

  const returnSearch = returnParams.toString();
  const registryLink = `/citizens${returnSearch ? `?${returnSearch}` : ""}`;

  useEffect(() => {
    document.title = data
      ? `${fullName(data.basic)} · Реестр граждан`
      : "Карточка гражданина · Реестр граждан";
  }, [data]);

  return (
    <>
      <Link className={styles.backLink} to={registryLink}>
        <ArrowLeftOutlined />К списку граждан
      </Link>
      {loading ? (
        <LoadingState />
      ) : error &&
        !(error instanceof ApiError && error.code === "CITIZEN_NOT_FOUND") &&
        !data ? (
        <DataErrorState error={error} retry={() => void refetch()} />
      ) : !data ? (
        <div className={content.surface}>
          <Result
            status="404"
            title="Гражданин не найден"
            subTitle="Такой записи нет в реестре. Вернитесь к списку и выберите другую карточку."
            extra={<Link to={registryLink}>Открыть реестр</Link>}
          />
        </div>
      ) : (
        <>
          {error && (
            <>
              <DataErrorState error={error} retry={() => void refetch()} />
              <Alert
                type="warning"
                title="Показана ранее загруженная карточка; данные могут быть устаревшими. Активный черновик оставлен без изменений."
              />
            </>
          )}
          <CitizenCard key={data.id} citizen={data} />
        </>
      )}
    </>
  );
}
