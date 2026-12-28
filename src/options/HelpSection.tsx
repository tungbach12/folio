import { StatusBadge } from '../shared/components';
import { getExtensionVersion, t } from '../shared/i18n';
import { IconBook, IconExternal, IconFileText, IconSparkles } from '../shared/icons';
import styles from './options.module.css';

export function HelpSection() {
  const version = getExtensionVersion();
  const cards = [
    {
      href: 'guide.html',
      title: t('helpGuideTitle'),
      desc: t('helpGuideDesc'),
      icon: IconBook,
      external: false,
    },
    {
      href: 'update.html',
      title: t('helpChangelogTitle'),
      desc: t('helpChangelogDesc'),
      icon: IconSparkles,
      external: false,
    },
    {
      href: 'legal.html',
      title: t('helpLegalTitle'),
      desc: t('helpLegalDesc'),
      icon: IconFileText,
      external: false,
    },
    {
      href: 'https://github.com/tungbach12/folio',
      title: t('helpSourceTitle'),
      desc: t('helpSourceDesc'),
      icon: IconExternal,
      external: true,
    },
  ];

  return (
    <div class={styles.sectionStack}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <div>
            <h2 class={styles.cardTitle}>{t('appName')}</h2>
            <p class={styles.cardDesc}>{t('appDesc')}</p>
          </div>
          <StatusBadge tone="accent">
            {t('helpVersionLabel')} {version}
          </StatusBadge>
        </div>
      </section>

      <div class={styles.helpGrid}>
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <a
              key={card.href}
              class={styles.helpCard}
              href={card.href}
              target={card.external ? '_blank' : undefined}
              rel={card.external ? 'noreferrer' : undefined}
            >
              <div class={styles.helpCardHead}>
                <Icon size={18} />
                <IconExternal size={13} />
              </div>
              <h3 class={styles.helpCardTitle}>{card.title}</h3>
              <p class={styles.helpCardDesc}>{card.desc}</p>
            </a>
          );
        })}
      </div>
    </div>
  );
}
