/** ¿Estamos en un Mac (o iPad/iPhone)? Para mostrar ⌘ o Ctrl en los atajos. */
export const isApple = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent)

export const MOD = isApple ? '⌘' : 'Ctrl'
