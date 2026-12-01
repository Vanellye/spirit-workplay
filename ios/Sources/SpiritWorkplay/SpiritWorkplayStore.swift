import Foundation

/// Reads the bundled Spirit Workplay data files and implements the
/// simulation-only surface shared with the JS entry (src/index.js).
///
/// The bundled JSONs in Resources/ are build-time copies of the repository
/// files (provider/provider-registry.json and the two
/// settings/<app>.spirit.settings.json files). Regenerate them from the
/// repository files whenever those change; this store never invents data.
///
/// No network calls, no credentials, no live provider access.
public struct SpiritWorkplayStore {

    // MARK: - Decoded shapes (snake_case keys as in the repository JSONs)

    public struct ProviderModel: Codable {
        public let id: String
        public let role: String
    }

    public struct Provider: Codable {
        public let id: String
        public let displayName: String
        public let api: String
        public let baseURL: String
        public let defaultModelAlias: String
        public let models: [ProviderModel]

        enum CodingKeys: String, CodingKey {
            case id, api, models
            case displayName = "display_name"
            case baseURL = "base_url"
            case defaultModelAlias = "default_model_alias"
        }
    }

    public struct Registry: Codable {
        public let interfaceName: String
        public let law: String
        public let version: String
        public let providers: [Provider]

        enum CodingKeys: String, CodingKey {
            case law, version, providers
            case interfaceName = "interface"
        }
    }

    public struct Personality: Codable {
        public let voice: String
        public let wisdomMode: String
        public let reflection: Int
        public let compassion: Int
        public let curiosity: Int
        public let directness: Int
        public let rituals: [String]
        public let boundaries: [String]

        enum CodingKeys: String, CodingKey {
            case voice, reflection, compassion, curiosity, directness, rituals, boundaries
            case wisdomMode = "wisdom_mode"
        }
    }

    public struct Settings: Codable {
        public let applicationId: String
        public let ownerId: String
        public let spiritId: String
        public let defaultProvider: String
        public let selectedModel: String
        public let memoryPolicy: String
        public let runflowPolicy: String
        public let law: String
        public let namespace: String
        public let updatedAt: String
        public let personality: Personality
        public let toolAllowlist: [String]

        enum CodingKeys: String, CodingKey {
            case law, namespace, personality
            case applicationId = "application_id"
            case ownerId = "owner_id"
            case spiritId = "spirit_id"
            case defaultProvider = "default_provider"
            case selectedModel = "selected_model"
            case memoryPolicy = "memory_policy"
            case runflowPolicy = "runflow_policy"
            case updatedAt = "updated_at"
            case toolAllowlist = "tool_allowlist"
        }
    }

    // MARK: - Loading

    /// Locates a bundled JSON resource. SwiftPM places processed resources
    /// either under Resources/ or at the bundle root, depending on the
    /// toolchain; try both.
    private func resourceURL(name: String) -> URL? {
        if let url = Bundle.module.url(forResource: name, withExtension: "json", subdirectory: "Resources") {
            return url
        }
        return Bundle.module.url(forResource: name, withExtension: "json")
    }

    private func loadJSON<T: Decodable>(_ name: String, as type: T.Type) throws -> T {
        guard let url = resourceURL(name: name) else {
            throw NSError(domain: "SpiritWorkplay", code: 1, userInfo: [NSLocalizedDescriptionKey: "missing bundled resource: \(name).json"])
        }
        let data = try Data(contentsOf: url)
        return try JSONDecoder().decode(T.self, from: data)
    }

    private func loadJSONObject(_ name: String) throws -> [String: Any] {
        guard let url = resourceURL(name: name) else {
            throw NSError(domain: "SpiritWorkplay", code: 1, userInfo: [NSLocalizedDescriptionKey: "missing bundled resource: \(name).json"])
        }
        let data = try Data(contentsOf: url)
        guard let object = try JSONSerialization.jsonObject(with: data) as? [String: Any] else {
            throw NSError(domain: "SpiritWorkplay", code: 2, userInfo: [NSLocalizedDescriptionKey: "\(name).json is not a JSON object"])
        }
        return object
    }

    public func loadRegistry() throws -> Registry {
        try loadJSON("provider-registry", as: Registry.self)
    }

    public func loadSettings(app: String) throws -> Settings {
        switch app {
        case "standalone":
            return try loadJSON("standalone.spirit.settings", as: Settings.self)
        case "ashshow":
            return try loadJSON("ashshow.spirit.settings", as: Settings.self)
        default:
            throw NSError(domain: "SpiritWorkplay", code: 3, userInfo: [NSLocalizedDescriptionKey: "unknown application: \(app)"])
        }
    }

    public func loadRegistryObject() throws -> [String: Any] {
        try loadJSONObject("provider-registry")
    }

    public func loadSettingsObject(app: String) throws -> [String: Any] {
        switch app {
        case "standalone":
            return try loadJSONObject("standalone.spirit.settings")
        case "ashshow":
            return try loadJSONObject("ashshow.spirit.settings")
        default:
            throw NSError(domain: "SpiritWorkplay", code: 3, userInfo: [NSLocalizedDescriptionKey: "unknown application: \(app)"])
        }
    }

    // MARK: - Simulated reply (same shaping as the JS entry)

    /// Deterministic simulated reply. `ritual` is the app's first ritual,
    /// or nil when the app has none. The reply is labelled as simulated.
    public static func simulatedReply(
        provider: String,
        model: String,
        input: String,
        voice: String,
        wisdomMode: String,
        ritual: String?
    ) -> String {
        let ritualLine = ritual.map { "Ritual: \($0). " } ?? ""
        return "[simulated · \(provider)/\(model) · voice \(voice) · \(wisdomMode)] \(ritualLine)Received: \(input)"
    }

    // MARK: - Envelope validation (mirrors runflow/task-envelope.schema.json)

    /// Validates an envelope dictionary against the TaskEnvelope schema.
    /// Returns the list of violations; empty means valid.
    public static func validateEnvelope(_ envelope: [String: Any]) -> [String] {
        var errors: [String] = []

        if let id = envelope["id"] as? NSNumber {
            if id.doubleValue.truncatingRemainder(dividingBy: 1) != 0 {
                errors.append("id must be an integer")
            }
        } else {
            errors.append("id must be an integer")
        }

        if let title = envelope["title"] as? String, !title.isEmpty {
            // ok
        } else {
            errors.append("title must be a non-empty string")
        }

        let owners = ["PIEVE", "PAX", "PET", "WORK"]
        if let owner = envelope["owner"] as? String, owners.contains(owner) {
            // ok
        } else {
            errors.append("owner must be one of PIEVE, PAX, PET, WORK")
        }

        if let risk = envelope["risk"] as? NSNumber,
           risk.doubleValue.truncatingRemainder(dividingBy: 1) == 0,
           risk.intValue >= 0, risk.intValue <= 3 {
            // ok
        } else {
            errors.append("risk must be an integer 0-3")
        }

        if let scope = envelope["scope"] as? String, !scope.isEmpty {
            // ok
        } else {
            errors.append("scope must be a non-empty string")
        }

        let statuses = ["DRAFT", "READY", "AUTHORIZED", "REVIEW", "COMPLETE"]
        if let status = envelope["status"] as? String, statuses.contains(status) {
            // ok
        } else {
            errors.append("status must be one of DRAFT, READY, AUTHORIZED, REVIEW, COMPLETE")
        }

        return errors
    }
}
