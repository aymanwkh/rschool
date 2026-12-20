import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Modal, Button } from "react-bootstrap";
import { ExclamationTriangleFill } from "react-bootstrap-icons";

export interface ConfirmDeleteOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
}

interface InternalModalProps {
  show: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  confirmLabel: string;
  children: ReactNode;
}

function DeleteConfirmModal({
  show,
  onClose,
  onConfirm,
  title,
  confirmLabel,
  children,
}: InternalModalProps) {
  return (
    <Modal show={show} onHide={onClose} centered>
      <Modal.Header closeButton>
        <Modal.Title className="d-flex align-items-center gap-2 text-danger">
          <ExclamationTriangleFill /> {title}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>{children}</Modal.Body>

      <Modal.Footer>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" variant="danger" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export function confirmDelete({
  title = "Confirm Deletion",
  message,
  confirmLabel = "Delete",
}: ConfirmDeleteOptions): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    const cleanup = () => {
      // Wait 200ms for Bootstrap's fade-out animation before unmounting
      setTimeout(() => {
        root.unmount();
        container.remove();
      }, 200);
    };

    const renderModal = (show: boolean) => {
      root.render(
        <DeleteConfirmModal
          show={show}
          title={title}
          confirmLabel={confirmLabel}
          onClose={() => {
            renderModal(false);
            resolve(false);
            cleanup();
          }}
          onConfirm={() => {
            renderModal(false);
            resolve(true);
            cleanup();
          }}
        >
            <p className="mb-0">
                  {message}

      </p>
        </DeleteConfirmModal>
      );
    };

    renderModal(true);
  });
}
