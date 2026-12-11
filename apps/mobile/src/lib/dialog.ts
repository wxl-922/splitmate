export type DialogButton = {
  text: string;
  style?: 'cancel' | 'destructive';
  onPress?: () => void;
};

export type DialogContent = {
  title: string;
  message: string;
  /** Leave out for a message that only needs to be acknowledged. */
  buttons?: DialogButton[];
};

type DialogListener = (content: DialogContent) => void;

let activeListener: DialogListener | null = null;

/** Shows a dialog in the app's own style, in place of the system `Alert.alert`. */
export function showDialog(title: string, message: string, buttons?: DialogButton[]) {
  activeListener?.({ title, message, buttons });
}

export function subscribeToDialogs(listener: DialogListener) {
  activeListener = listener;

  return () => {
    if (activeListener === listener) {
      activeListener = null;
    }
  };
}
