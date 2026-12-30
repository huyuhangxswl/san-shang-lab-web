export function cleanAiText(text: string): string {
  return String(text || '')
    .replace(/\r/g, '')
    .replace(/\*\*/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '• ')
    .trim();
}

export default function AiText({ text }: { text: string }) {
  const paragraphs = cleanAiText(text)
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  return (
    <div className="ai-text">
      {paragraphs.map((line, index) => (
        <p key={index} className={line.startsWith('• ') ? 'is-bullet' : ''}>{line.replace(/^•\s*/, '')}</p>
      ))}
    </div>
  );
}
