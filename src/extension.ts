import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

export function activate(context: vscode.ExtensionContext) {
	console.log("EXTENSION STARTED");

	const provider: vscode.DefinitionProvider = {
		provideDefinition(document, position) {
			const config = vscode.workspace.getConfiguration(
				'pathUpwardDefinitionProvider'
			);

			const extensions: string[] =
				config.get('fileExtensions', []);

			const currentExt =
				path.extname(document.uri.fsPath);

			if (!extensions.includes(currentExt)) {
				return;
			}

			const range = document.getWordRangeAtPosition(
				position,
				/["']?([a-zA-Z0-9_\-./\\:]+)["']?/
			);

			if (!range) {
				return;
			}

			let raw = document.getText(range);
			raw = raw.replace(/^['"]|['"]$/g, '');

			if (!raw) {
				return;
			}

			// Абсолютный путь
			if (path.isAbsolute(raw)) {
				if (fs.existsSync(raw)) {
					return new vscode.Location(
						vscode.Uri.file(raw),
						new vscode.Position(0, 0)
					);
				}
				return;
			}

			// Относительный путь
			const parts = raw.split(/[\\/]/);
			const rootFolderName = parts[0];

			let currentDir = path.dirname(document.uri.fsPath);

			while (true) {
				const baseName = path.basename(currentDir);

				if (baseName === rootFolderName) {
					const candidate = path.join(currentDir, ...parts.slice(1));

					if (fs.existsSync(candidate)) {
						return new vscode.Location(
							vscode.Uri.file(candidate),
							new vscode.Position(0, 0)
						);
					}
				}

				const parent = path.dirname(currentDir);
				if (parent === currentDir) {
					break;
				}

				currentDir = parent;
			}

			return;
		}
	};

	context.subscriptions.push(
		vscode.languages.registerDefinitionProvider(
			{ scheme: 'file' },
			provider
		)
	);
}

export function deactivate() { }
