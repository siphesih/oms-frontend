import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ListRow, ListSection } from '../components/ListRow';
import { HELP_TOPICS } from './helpTopics';
import styles from './AccountPage.module.css';

// "Help and support": one row per topic; a row opens its answer in place.
// /help?topic=<id> opens that topic (the Profile page links here that way).
export function HelpPage() {
  const { isAdmin } = useAuth();
  const [params] = useSearchParams();
  const [open, setOpen] = useState<string | null>(params.get('topic'));

  const topics = HELP_TOPICS.filter((t) => !t.adminOnly || isAdmin);

  return (
    <div className={styles.page}>
      <ListSection title="Help and support">
        {topics.map((topic) => {
          const expanded = open === topic.id;
          return (
            <div key={topic.id}>
              <ListRow
                title={topic.title}
                onClick={() => setOpen(expanded ? null : topic.id)}
                expanded={expanded}
                ariaControls={`help-${topic.id}`}
              />
              {expanded && (
                <div id={`help-${topic.id}`} className={styles.answer}>
                  {topic.body.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </ListSection>
    </div>
  );
}
