/** `Alert` de React Native ne fait rien dans un navigateur. */
export const notify = (title: string, message: string): void => window.alert(`${title}\n${message}`);
