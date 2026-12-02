// swift-tools-version: 5.9
// Spirit Workplay — Swift wrapper (Capacitor 8, SPM).
// The package and product names are derived from the npm name
// @vanellye/spirit-workplay, as the Capacitor CLI requires: it strips @,
// turns / and - into _, then camel-cases each segment and capitalises
// the first letter. Keep them in sync with package.json or `cap sync ios`
// will fail to resolve the package.
import PackageDescription

let package = Package(
    name: "VanellyeSpiritWorkplay",
    platforms: [.iOS(.v15)],
    products: [
        .library(
            name: "VanellyeSpiritWorkplay",
            targets: ["SpiritWorkplay"]
        )
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", from: "8.0.0")
    ],
    targets: [
        .target(
            name: "SpiritWorkplay",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm")
            ],
            path: "ios/Sources/SpiritWorkplay",
            resources: [.process("Resources")]
        )
    ]
)
