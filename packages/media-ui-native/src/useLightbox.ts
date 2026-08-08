// -----------------------------------------------------------------------------
// RN equivalent of the web Lightbox. No focus trap here - React Native has no
// DOM focus/Tab semantics, so that concern simply doesn't exist on this
// platform. What carries over conceptually is: consumer owns open/closed +
// current item state, this hook owns navigation prop shaping. Hardware back
// button handling is deliberately left to the consumer (via RN's
// BackHandler) rather than baked in here, to keep this package's only
// dependency "react", not "react-native".
// -----------------------------------------------------------------------------

export interface UseLightboxOptions {
  isOpen: boolean;
  onClose: () => void;
  onNext?: () => void;
  onPrev?: () => void;
}

export interface UseLightboxResult {
  /** Spread onto a <Modal {...getModalProps()} /> */
  getModalProps: () => {
    visible: boolean;
    transparent: boolean;
    animationType: "fade";
    onRequestClose: () => void;
  };
  getCloseButtonProps: () => { onPress: () => void; accessibilityLabel: string };
  getNextButtonProps: () => { onPress: () => void; accessibilityLabel: string; disabled: boolean };
  getPrevButtonProps: () => { onPress: () => void; accessibilityLabel: string; disabled: boolean };
}

export function useLightbox({ isOpen, onClose, onNext, onPrev }: UseLightboxOptions): UseLightboxResult {
  return {
    getModalProps: () => ({
      visible: isOpen,
      transparent: true,
      animationType: "fade",
      onRequestClose: onClose, // covers Android hardware back button
    }),
    getCloseButtonProps: () => ({
      onPress: onClose,
      accessibilityLabel: "Close",
    }),
    getNextButtonProps: () => ({
      onPress: () => onNext?.(),
      accessibilityLabel: "Next",
      disabled: !onNext,
    }),
    getPrevButtonProps: () => ({
      onPress: () => onPrev?.(),
      accessibilityLabel: "Previous",
      disabled: !onPrev,
    }),
  };
}
