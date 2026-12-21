import PainDiagram from '../components/PainDiagram';

export default function App() {
  return (
    <PainDiagram
      onComplete={result => {
        console.log('Pain diagram submitted:', result);
      }}
      onBack={() => {
        console.log('Back pressed from the pain diagram');
      }}
    />
  );
}
