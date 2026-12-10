import type { InsightLine } from '@zerorez/shared';

type Props = {
  title: string;
  insights: InsightLine[] | string[];
  className?: string;
};

function isInsightLine(item: InsightLine | string): item is InsightLine {
  return typeof item === 'object' && item != null && 'emphasize' in item && 'text' in item;
}

export function InsightsCard({ title, insights, className = 'sec' }: Props) {
  if (!insights.length) return null;
  return (
    <div className={className}>
      <h2>{title}</h2>
      <ul className="ins" style={{ marginTop: 12 }}>
        {insights.map((line, i) => {
          if (isInsightLine(line)) {
            return (
              <li key={`${line.emphasize}-${i}`}>
                <em>{line.emphasize}</em>
                {line.text}
              </li>
            );
          }
          return <li key={`${line}-${i}`}>{line}</li>;
        })}
      </ul>
    </div>
  );
}
