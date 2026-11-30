export function DashboardPage({
  header,
  searchPanel,
  resetModal,
  updateModal,
  children,
}) {
  return (
    <div className="dashboard-viewport flex flex-col max-w-[1400px] mx-auto overflow-hidden transition-colors duration-300">
      {header}
      {searchPanel}
      {resetModal}
      {updateModal}
      {children}
    </div>
  );
}
