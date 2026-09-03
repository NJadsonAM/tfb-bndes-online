CREATE TABLE `tfb_rates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tfb36_30` double NOT NULL,
	`tfb60_30` double NOT NULL,
	`tfb84_30` double NOT NULL,
	`tfb120_30` double NOT NULL,
	`tfb36_90` double NOT NULL,
	`tfb60_90` double NOT NULL,
	`tfb84_90` double NOT NULL,
	`tfb120_90` double NOT NULL,
	`quoteDate` varchar(16) NOT NULL,
	`sourceUrl` varchar(512) NOT NULL,
	`synchronizedAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tfb_rates_id` PRIMARY KEY(`id`)
);
