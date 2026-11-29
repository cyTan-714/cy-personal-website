import { useEffect } from 'react'
import { useContent } from '../content'

type PageMeta = {
  title?: string // e.g. 'About'. Leave it out on the homepage to use the full site title.
  description?: string // what search engines may show under the title
}

// Sets the browser tab title and the page description. index.html already has
// both for the first load (and for apps that don't run JavaScript); this keeps
// them right as the visitor moves between pages.
export function usePageMeta({ title, description }: PageMeta = {}) {
  const { profile } = useContent()
  const fullTitle = title ? `${title} · ${profile.name}` : profile.meta.title
  const fullDescription = description ?? profile.meta.description

  // Changing the page's <head> happens outside React, so it goes in useEffect
  useEffect(() => {
    document.title = fullTitle
    document.querySelector('meta[name="description"]')?.setAttribute('content', fullDescription)
  }, [fullTitle, fullDescription])
}
