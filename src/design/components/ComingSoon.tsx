import PageHeader from './PageHeader';

export default function ComingSoon({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="p-8">
        <div className="rounded-2xl border border-dashed border-[#D9D1C5] bg-white px-6 py-16 text-center">
          <p className="m-0 font-heading text-xl font-normal">{title} is not designed yet</p>
          <p className="mt-2 text-sm text-ink-muted">This route is a placeholder until the screen is built.</p>
        </div>
      </div>
    </>
  );
}
