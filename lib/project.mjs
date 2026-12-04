import fs from 'node:fs/promises';
import { escapeHtml, renderDocument } from './html.mjs';

export async function readProject() {
  return JSON.parse(await fs.readFile(new URL('../docs/ai/project.jsonld', import.meta.url), 'utf8'));
}

export function renderProjectHtml(project) {
  const { author } = project;
  return renderDocument({
    title: `${project.name} — ${author.name}`,
    description: `${project.description} By ${author.name}, ${author.jobTitle}.`,
    url: project.url,
    indexable: true,
    jsonLd: project,
    author,
    body: `    <header>
      <h1>${escapeHtml(project.name)}</h1>
      <p class="summary">${escapeHtml(project.description)}</p>
    </header>
    <p><a href="${escapeHtml(project.codeRepository)}">Source code and usage</a></p>
    <footer>Built by <a rel="author" href="${escapeHtml(author.url)}">${escapeHtml(author.name)}</a>, ${escapeHtml(author.jobTitle)} · <a href="./project.jsonld">Project metadata</a></footer>`
  });
}
