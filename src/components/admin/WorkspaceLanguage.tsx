'use client'

import { TranslationProvider, useTranslation } from '@payloadcms/ui'
import { useMemo, type ReactNode } from 'react'

export function WorkspaceLanguage({ children }: { children?: ReactNode }) {
  const { i18n, languageOptions, switchLanguage } = useTranslation()
  const translations = useMemo(() => {
    const { translations: original } = i18n
    const group = (key: string) => {
      const value = original[key]
      return value && typeof value === 'object' ? value : {}
    }
    return {
      ...original,
      general: { ...group('general'), payloadSettings: 'Workspace settings' },
      figma: {
        ...group('figma'),
        logInWithFigma: 'Continue with staff sign-in',
        makePermission: 'Workspace access',
        managedByFigma: 'Managed by your organization',
      },
    }
  }, [i18n])

  return (
    <TranslationProvider
      dateFNSKey={i18n.dateFNSKey}
      fallbackLang="en"
      language={i18n.language}
      languageOptions={languageOptions}
      onLanguageChange={switchLanguage}
      translations={translations}
    >
      {children}
    </TranslationProvider>
  )
}
