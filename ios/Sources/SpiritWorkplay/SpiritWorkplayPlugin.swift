import Capacitor
import Foundation

/// Capacitor bridge for Spirit Workplay (iOS).
/// The jsName "SpiritWorkplay" must match the registerPlugin name in
/// src/capacitor.ts and the @CapacitorPlugin name on Android.
@objc(SpiritWorkplayPlugin)
public class SpiritWorkplayPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SpiritWorkplayPlugin"
    public let jsName = "SpiritWorkplay"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "listProviders", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getSettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "simulatedReply", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "validateEnvelope", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "runtimeInfo", returnType: CAPPluginReturnPromise),
    ]

    private let store = SpiritWorkplayStore()

    @objc func listProviders(_ call: CAPPluginCall) {
        do {
            let registry = try store.loadRegistry()
            let providers: [[String: Any]] = registry.providers.map { provider in
                [
                    "id": provider.id,
                    "display_name": provider.displayName,
                    "api": provider.api,
                    "base_url": provider.baseURL,
                    "default_model_alias": provider.defaultModelAlias,
                    "models": provider.models.map { ["id": $0.id, "role": $0.role] },
                ]
            }
            call.resolve(["providers": providers])
        } catch {
            call.reject("failed to load provider registry: \(error.localizedDescription)")
        }
    }

    @objc func getSettings(_ call: CAPPluginCall) {
        guard let app = call.getString("app") else {
            call.reject("app is required: 'standalone' or 'ashshow'")
            return
        }
        do {
            let settings = try store.loadSettingsObject(app: app)
            call.resolve(["settings": settings])
        } catch {
            call.reject("unknown application: \(app)")
        }
    }

    @objc func simulatedReply(_ call: CAPPluginCall) {
        guard let provider = call.getString("provider"),
              let model = call.getString("model"),
              let input = call.getString("input") else {
            call.reject("provider, model and input are required")
            return
        }
        var voice = "Guide"
        var wisdomMode = "Inquiry Led"
        var ritual: String?
        if let app = call.getString("app") {
            do {
                let settings = try store.loadSettings(app: app)
                voice = settings.personality.voice
                wisdomMode = settings.personality.wisdomMode
                ritual = settings.personality.rituals.first
            } catch {
                call.reject("unknown application: \(app)")
                return
            }
        }
        let reply = SpiritWorkplayStore.simulatedReply(
            provider: provider,
            model: model,
            input: input,
            voice: voice,
            wisdomMode: wisdomMode,
            ritual: ritual
        )
        call.resolve(["reply": reply])
    }

    @objc func validateEnvelope(_ call: CAPPluginCall) {
        guard let envelope = call.getObject("envelope") else {
            call.reject("envelope is required")
            return
        }
        let errors = SpiritWorkplayStore.validateEnvelope(envelope)
        call.resolve(["valid": errors.isEmpty, "errors": errors])
    }

    @objc func runtimeInfo(_ call: CAPPluginCall) {
        do {
            let registry = try store.loadRegistry()
            call.resolve([
                "interface": registry.interfaceName,
                "law": registry.law,
                "version": "0.1.0",
                "simulation": "simulation-first",
            ])
        } catch {
            call.reject("failed to load provider registry: \(error.localizedDescription)")
        }
    }
}
