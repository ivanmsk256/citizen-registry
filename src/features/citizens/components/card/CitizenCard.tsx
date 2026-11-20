import dayjs from "dayjs";
import { Tabs } from "antd";
import type { ComponentType } from "react";
import { useSearchParams } from "react-router-dom";
import { formatDate, yearLabel, yearsOld } from "../../../../shared/lib/format";
import content from "../../../../shared/styles/content.module.css";
import { fullName } from "../../model/presentation";
import { regionLabel } from "../../model/regions";
import {
  citizenSections,
  type Citizen,
  type CitizenSection,
} from "../../model/schema";
import { CitizenAvatar } from "../CitizenAvatar";
import styles from "./CitizenCard.module.css";
import { BasicSection } from "./sections/basic/BasicSection";
import { ContactsSection } from "./sections/contacts/ContactsSection";
import { DocumentsSection } from "./sections/documents/DocumentsSection";
import { EducationSection } from "./sections/education/EducationSection";
import { EmploymentSection } from "./sections/employment/EmploymentSection";
import { FamilySection } from "./sections/family/FamilySection";

type SectionProps = { citizen: Citizen };

// Вкладки в порядке citizenSections; у коллекций в подписи — число записей.
const tabs: Record<
  CitizenSection,
  { title: string; Section: ComponentType<SectionProps> }
> = {
  basic: { title: "Основные сведения", Section: BasicSection },
  contacts: { title: "Контакты", Section: ContactsSection },
  documents: { title: "Документы", Section: DocumentsSection },
  family: { title: "Семья", Section: FamilySection },
  education: { title: "Образование", Section: EducationSection },
  employment: {
    title: "Трудовая деятельность",
    Section: EmploymentSection,
  },
};

function TabLabel({ title, count }: { title: string; count?: number }) {
  return (
    <span>
      {title}
      {count !== undefined && (
        <>
          {" "}
          <span className={styles.tabCount}>{count}</span>
        </>
      )}
    </span>
  );
}

export function CitizenCard({ citizen }: { citizen: Citizen }) {
  const { basic } = citizen;
  const [params, setParams] = useSearchParams();
  const requested = params.get("section");
  const active =
    citizenSections.find((section) => section === requested) ?? "basic";

  const age = yearsOld(basic.birthDate, dayjs().format("YYYY-MM-DD"));

  return (
    <>
      <section className={`${content.surface} ${styles.profileSummary}`}>
        <CitizenAvatar citizen={basic} profile />
        <div className={styles.profileName}>
          <h1>{fullName(basic)}</h1>
          <p className={styles.profileFacts}>
            <span>{formatDate(basic.birthDate)}</span>
            <span>
              {age} {yearLabel(age)}
            </span>
            <span>{citizen.id}</span>
            <span>{regionLabel(citizen.contacts.region)}</span>
          </p>
        </div>
        <dl className={styles.profileRegistration}>
          <dt>Дата включения в реестр</dt>
          <dd>{formatDate(citizen.registeredAt)}</dd>
        </dl>
      </section>
      <section
        className={`${content.surface} ${styles.profileDetails}`}
        aria-label="Разделы карточки"
      >
        <Tabs
          classNames={{ header: styles.tabsHeader, item: styles.tab }}
          activeKey={active}
          onChange={(key) => {
            const next = new URLSearchParams(params);
            next.set("section", key);
            setParams(next);
          }}
          destroyOnHidden={false}
          items={citizenSections.map((key) => {
            const { title, Section } = tabs[key];
            const records = citizen[key];

            return {
              key,
              label: (
                <TabLabel
                  title={title}
                  count={Array.isArray(records) ? records.length : undefined}
                />
              ),
              // Неактивные разделы не монтируются: открыт не больше одного редактора.
              children: active === key && <Section citizen={citizen} />,
            };
          })}
        />
      </section>
    </>
  );
}
