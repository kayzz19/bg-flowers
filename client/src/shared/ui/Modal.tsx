import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from 'react';

export function Modal(props: ComponentPropsWithoutRef<'dialog'>) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    dialog.current?.showModal();
  }, []);

  return <dialog {...props} ref={dialog} />;
}
