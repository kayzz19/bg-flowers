import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from 'react';

export function Modal({
  onCancel,
  onSubmit,
  ...props
}: ComponentPropsWithoutRef<'dialog'>) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    dialog.current?.showModal();
  }, []);

  function close(returnValue?: string) {
    const element = dialog.current;
    if (!element?.open || element.hasAttribute('data-closing')) return;

    element.setAttribute('data-closing', '');
    const exit = element
      .getAnimations?.()
      .find(
        (animation) =>
          typeof CSSAnimation !== 'undefined' &&
          animation instanceof CSSAnimation &&
          animation.animationName === 'motion-dialog-out',
      );

    function finish() {
      if (element?.isConnected && element.open) element.close(returnValue);
    }

    if (exit) void exit.finished.then(finish, finish);
    else finish();
  }

  return (
    <dialog
      {...props}
      ref={dialog}
      data-motion-dialog
      onCancel={(event) => {
        onCancel?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        close();
      }}
      onSubmit={(event) => {
        onSubmit?.(event);
        if (
          event.defaultPrevented ||
          !(event.target instanceof HTMLFormElement) ||
          event.target.method !== 'dialog'
        )
          return;

        event.preventDefault();
        const submitter =
          event.nativeEvent instanceof SubmitEvent
            ? event.nativeEvent.submitter
            : null;
        close(
          submitter instanceof HTMLButtonElement ||
            submitter instanceof HTMLInputElement
            ? submitter.value
            : undefined,
        );
      }}
    />
  );
}
