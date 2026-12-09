import { Converter } from "./_converter/converter";

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-1 flex-col px-4 pb-4 text-[15px] [word-break:keep-all] sm:px-5">
      <main className="flex flex-col">
        <Converter />
      </main>
    </div>
  );
}
