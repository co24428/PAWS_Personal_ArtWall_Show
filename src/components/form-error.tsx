export function FormError({ id, message }: { id?: string; message?: string }) {
  return (
    <p id={id} role="alert" className="mt-2 text-sm text-danger empty:hidden">
      {message}
    </p>
  );
}
