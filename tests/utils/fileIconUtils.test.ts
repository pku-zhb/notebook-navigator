/*
 * Notebook Navigator - Plugin for Obsidian
 * Copyright (c) 2025-2026 Johan Sanneblad
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */
import { describe, expect, it } from 'vitest';
import {
    buildFileNameIconNeedles,
    resolveFileIconId,
    resolveFileNameMatchColorFromNeedles,
    resolveFileNameMatchIconId,
    resolveFileNameMatchIconIdFromNeedles,
    resolveFileTypeIconColor,
    resolveFileTypeIconId,
    resolveFileTypeIconKey
} from '../../src/utils/fileIconUtils';
import { createTestTFile } from './createTestTFile';

describe('resolveFileNameMatchIconId', () => {
    it('returns null for empty basenames', () => {
        const needles = buildFileNameIconNeedles({ meeting: 'LiCalendar' });
        expect(resolveFileNameMatchIconIdFromNeedles('', needles)).toBe(null);
    });

    it('matches case-insensitively and prefers longer needles', () => {
        const iconMap = {
            meet: 'LiCheckCircle',
            meeting: 'LiCalendar',
            invoice: 'LiReceipt'
        };

        const needles = buildFileNameIconNeedles(iconMap);
        expect(resolveFileNameMatchIconIdFromNeedles('Meeting notes', needles)).toBe('calendar');
        expect(resolveFileNameMatchIconIdFromNeedles('Invoice 2025', needles)).toBe('receipt');
        expect(resolveFileNameMatchIconId('Invoice 2025', iconMap)).toBe('receipt');
    });

    it('breaks ties by needle sort order', () => {
        const iconMap = {
            ab: 'custom-pack:icon-ab',
            aa: 'custom-pack:icon-aa'
        };

        const needles = buildFileNameIconNeedles(iconMap);
        expect(resolveFileNameMatchIconIdFromNeedles('aab', needles)).toBe('custom-pack:icon-aa');
    });

    it('ignores empty needles and empty icon IDs', () => {
        const iconMap = {
            meeting: 'LiCalendar',
            '': 'invalid',
            invoice: ''
        };

        const needles = buildFileNameIconNeedles(iconMap);
        expect(resolveFileNameMatchIconIdFromNeedles('Invoice meeting', needles)).toBe('calendar');
    });

    it('supports resolving icons from display names', () => {
        const file = createTestTFile('Plain name.md');
        const settings = {
            showFilenameMatchIcons: true,
            fileNameIconMap: { meeting: 'LiCalendar' },
            showCategoryIcons: false,
            fileTypeIconMap: {}
        };

        expect(resolveFileIconId(file, settings)).toBe(null);
        expect(resolveFileIconId(file, settings, { fileNameForMatch: 'Meeting notes' })).toBe('calendar');
    });

    it('supports needles with trailing spaces', () => {
        const needles = buildFileNameIconNeedles({ 'ai ': 'LiBrain' });
        expect(resolveFileNameMatchIconIdFromNeedles('AI notes', needles)).toBe('brain');
        expect(resolveFileNameMatchIconIdFromNeedles('AInotes', needles)).toBe(null);
    });
});

describe('resolveFileTypeIconKey', () => {
    it('normalizes file extensions to lowercase', () => {
        const file = createTestTFile('Photo.PNG');
        expect(resolveFileTypeIconKey(file)).toBe('png');
    });

    describe('resolveFileTypeIconId', () => {
        it('returns null for empty keys', () => {
            expect(resolveFileTypeIconId('', { md: 'LiFileText' })).toBe(null);
        });

        it('uses explicit overrides before built-in mappings', () => {
            expect(resolveFileTypeIconId('md', { md: 'LiBookOpen' })).toBe('book-open');
        });

        it('falls back to built-in mappings when no override exists', () => {
            expect(resolveFileTypeIconId('md', {})).toBe('file-text');
            expect(resolveFileTypeIconId('png', {})).toBe('image');
        });

        it('returns null for unknown types without overrides', () => {
            expect(resolveFileTypeIconId('cpp', {})).toBe(null);
        });
    });

    it('returns excalidraw.md for .excalidraw.md filenames', () => {
        const file = createTestTFile('Drawing.excalidraw.md');
        expect(resolveFileTypeIconKey(file)).toBe('excalidraw.md');
    });

    it('returns excalidraw.md when excalidraw frontmatter flag is set', () => {
        const file = createTestTFile('Drawing.md');
        const metadataCacheStub = {
            getFileCache: () => ({ frontmatter: { 'excalidraw-plugin': true } })
        };

        expect(resolveFileTypeIconKey(file, metadataCacheStub)).toBe('excalidraw.md');
    });

    it('ignores false-like excalidraw frontmatter flags', () => {
        const file = createTestTFile('Drawing.md');
        const metadataCacheStub = {
            getFileCache: () => ({ frontmatter: { 'excalidraw-plugin': 'false' } })
        };

        expect(resolveFileTypeIconKey(file, metadataCacheStub)).toBe('md');
    });
});

describe('resolveFileTypeIconId with color in map', () => {
    it('returns icon id without color suffix', () => {
        expect(resolveFileTypeIconId('pdf', { pdf: 'LiBook:#ef4444' })).toBe('book');
    });

    it('returns icon id normally when no color', () => {
        expect(resolveFileTypeIconId('pdf', { pdf: 'LiBook' })).toBe('book');
    });
});

describe('resolveFileTypeIconColor', () => {
    it('returns color from map entry', () => {
        expect(resolveFileTypeIconColor('pdf', { pdf: 'LiBook:#ef4444' })).toBe('#ef4444');
    });

    it('returns null when no color in entry', () => {
        expect(resolveFileTypeIconColor('pdf', { pdf: 'LiBook' })).toBeNull();
    });

    it('returns null for missing key', () => {
        expect(resolveFileTypeIconColor('pdf', {})).toBeNull();
    });

    it('returns null for empty key', () => {
        expect(resolveFileTypeIconColor('', { pdf: 'LiBook:#ef4444' })).toBeNull();
    });
});

describe('buildFileNameIconNeedles with color', () => {
    it('stores color on needle and strips from iconId', () => {
        const needles = buildFileNameIconNeedles({ meeting: 'LiCalendar:#3b82f6' });
        expect(needles).toHaveLength(1);
        expect(needles[0].iconId).toBe('calendar');
        expect(needles[0].color).toBe('#3b82f6');
    });

    it('sets color to null when no color suffix', () => {
        const needles = buildFileNameIconNeedles({ meeting: 'LiCalendar' });
        expect(needles).toHaveLength(1);
        expect(needles[0].color).toBeNull();
    });
});

describe('resolveFileNameMatchColorFromNeedles', () => {
    it('returns color of matched needle', () => {
        const needles = buildFileNameIconNeedles({ meeting: 'LiCalendar:#3b82f6' });
        expect(resolveFileNameMatchColorFromNeedles('Meeting notes', needles)).toBe('#3b82f6');
    });

    it('returns null when matched needle has no color', () => {
        const needles = buildFileNameIconNeedles({ meeting: 'LiCalendar' });
        expect(resolveFileNameMatchColorFromNeedles('Meeting notes', needles)).toBeNull();
    });

    it('returns null when no needle matches', () => {
        const needles = buildFileNameIconNeedles({ meeting: 'LiCalendar:#3b82f6' });
        expect(resolveFileNameMatchColorFromNeedles('Invoice 2025', needles)).toBeNull();
    });
});
